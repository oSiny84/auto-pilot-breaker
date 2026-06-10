/// <reference lib="webworker" />
import { NOTIFICATION_TITLE } from './utils/constants';

export {};

declare const self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST: Array<{ url: string; revision: string | null }>;
};

const CACHE = 'apb-precache-v1';
// Injected at build time by vite-plugin-pwa (injectManifest strategy).
const ASSETS = self.__WB_MANIFEST.map((entry) => entry.url);

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await cache.addAll(['/', ...ASSETS]);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // App navigations: network-first so deploys show, cached shell when offline.
  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          return await fetch(request);
        } catch {
          const cache = await caches.open(CACHE);
          return (
            (await cache.match('/index.html')) ||
            (await cache.match('/')) ||
            Response.error()
          );
        }
      })(),
    );
    return;
  }

  // Static assets: cache-first.
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(request);
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response.ok) cache.put(request, response.clone());
        return response;
      } catch {
        return cached ?? Response.error();
      }
    })(),
  );
});

interface NotificationData {
  url?: string;
  questionId?: string;
  scheduledTime?: string;
  date?: string;
}

// Tapping a reminder opens (or focuses) the app on the right answer screen.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = (event.notification.data ?? {}) as NotificationData;
  const targetUrl = data.url ?? '/';
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });
      for (const client of windows) {
        await client.focus();
        client.postMessage({
          type: 'notification-click',
          questionId: data.questionId,
          scheduledTime: data.scheduledTime,
          date: data.date,
          url: targetUrl,
        });
        return;
      }
      await self.clients.openWindow(targetUrl);
    })(),
  );
});

// Best-effort background nudge (Chrome/Android). Timing is browser-controlled.
interface PeriodicSyncEvent extends ExtendableEvent {
  readonly tag: string;
}
self.addEventListener('periodicsync', ((event: PeriodicSyncEvent) => {
  if (event.tag !== 'apb-reminders') return;
  event.waitUntil(
    self.registration.showNotification(NOTIFICATION_TITLE, {
      body: '오늘의 질문에 답해볼 시간이에요.',
      tag: 'apb-periodic',
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      data: { url: '/' },
    }),
  );
}) as EventListener);

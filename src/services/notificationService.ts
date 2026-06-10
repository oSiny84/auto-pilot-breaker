import { Capacitor, type PluginListenerHandle } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import type { NotificationPermissionState, Question } from '../types';
import {
  NOTIFICATION_TITLE,
  NOTIF_ENABLED_KEY,
  NOTIF_SCHEDULE_KEY,
} from '../utils/constants';
import { currentTimeStr, todayStr } from '../utils/date';

/**
 * Notification service with two backends behind one API:
 *
 *  - NATIVE (Capacitor / Android): `@capacitor/local-notifications` schedules
 *    real OS alarms (daily, allowWhileIdle) that fire even when the app is
 *    closed. This is the reliable path on a device.
 *  - WEB (browser PWA): best-effort in-app timers + service-worker notifications
 *    + Periodic Background Sync. Cannot guarantee exact-time delivery when fully
 *    closed (browser constraint). See README.
 *
 * The store calls the same functions regardless of platform.
 */

const isNative = Capacitor.isNativePlatform();
const CHANNEL_ID = 'apb-reminders';
const TEST_NOTIFICATION_ID = 2147483600;

// ---------- shared helpers ----------

export function isSupported(): boolean {
  if (isNative) return true;
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function areNotificationsEnabled(): boolean {
  try {
    const raw = localStorage.getItem(NOTIF_ENABLED_KEY);
    return raw === null ? true : raw === 'true';
  } catch {
    return true;
  }
}

export function setNotificationsEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(NOTIF_ENABLED_KEY, String(enabled));
  } catch {
    /* ignore storage errors */
  }
}

function persistSchedule(questions: Question[]): void {
  try {
    const data = questions
      .filter((q) => q.enabled)
      .map((q) => ({ id: q.id, time: q.time, text: q.text }));
    localStorage.setItem(NOTIF_SCHEDULE_KEY, JSON.stringify(data));
  } catch {
    /* ignore */
  }
}

// ---------- permission ----------

let nativePermissionCache: NotificationPermissionState = 'default';

function mapDisplay(state: string): NotificationPermissionState {
  if (state === 'granted') return 'granted';
  if (state === 'denied') return 'denied';
  return 'default'; // 'prompt' | 'prompt-with-rationale'
}

export function getPermissionState(): NotificationPermissionState {
  if (isNative) return nativePermissionCache;
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission as NotificationPermissionState;
}

/** Async refresh — needed on native where permission is queried asynchronously. */
export async function refreshPermissionState(): Promise<NotificationPermissionState> {
  if (isNative) {
    try {
      const res = await LocalNotifications.checkPermissions();
      nativePermissionCache = mapDisplay(res.display);
    } catch {
      /* keep cache */
    }
    return nativePermissionCache;
  }
  return getPermissionState();
}

export async function requestPermission(): Promise<NotificationPermissionState> {
  if (isNative) {
    try {
      const res = await LocalNotifications.requestPermissions();
      nativePermissionCache = mapDisplay(res.display);
    } catch {
      /* ignore */
    }
    return nativePermissionCache;
  }
  if (!isSupported()) return 'unsupported';
  try {
    const result = await Notification.requestPermission();
    return result as NotificationPermissionState;
  } catch {
    return getPermissionState();
  }
}

// ---------- public scheduling API ----------

/** (Re)schedule reminders for all enabled questions. Idempotent. */
export async function scheduleAll(questions: Question[]): Promise<void> {
  if (isNative) {
    await nativeScheduleAll(questions);
    return;
  }
  webClearTimers();
  persistSchedule(questions);
  if (!isSupported() || getPermissionState() !== 'granted' || !areNotificationsEnabled()) {
    return;
  }
  for (const question of questions.filter((q) => q.enabled)) {
    webArmOne(question);
  }
  await webRegisterPeriodicSync();
}

/** Cancel all scheduled reminders. */
export async function cancelAll(): Promise<void> {
  if (isNative) {
    await nativeCancelAll();
    return;
  }
  webClearTimers();
  const registration = (await webGetRegistration()) as WebRegistrationWithSync | null;
  if (!registration) return;
  try {
    const shown = await registration.getNotifications();
    shown.forEach((n) => n.close());
  } catch {
    /* ignore */
  }
  try {
    await registration.periodicSync?.unregister(WEB_PERIODIC_TAG);
  } catch {
    /* ignore */
  }
}

/** Fire a sample notification now (Settings → 테스트 알림). */
export async function showTestNotification(): Promise<void> {
  if (isNative) {
    await ensureChannel();
    await LocalNotifications.schedule({
      notifications: [
        {
          id: TEST_NOTIFICATION_ID,
          title: NOTIFICATION_TITLE,
          body: '테스트 알림입니다. 이렇게 질문이 도착합니다.',
          channelId: CHANNEL_ID,
          schedule: { at: new Date(Date.now() + 2000), allowWhileIdle: true },
        },
      ],
    });
    return;
  }
  await webFireNotification({
    id: 'test',
    time: currentTimeStr(),
    text: '테스트 알림입니다. 이렇게 질문이 도착합니다.',
  });
}

/**
 * Register a handler for notification taps. On native this uses the Capacitor
 * listener; on web, taps are delivered via the service worker postMessage which
 * the app handles separately, so this is a no-op. Returns an unsubscribe fn.
 */
export function onNotificationTap(callback: (questionId: string) => void): () => void {
  if (!isNative) return () => {};
  let handle: PluginListenerHandle | undefined;
  void LocalNotifications.addListener('localNotificationActionPerformed', (action) => {
    const extra = action.notification.extra as { questionId?: string } | undefined;
    if (extra?.questionId) callback(extra.questionId);
  }).then((h) => {
    handle = h;
  });
  return () => {
    void handle?.remove();
  };
}

// ---------- native implementation ----------

function questionToId(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (Math.imul(31, hash) + id.charCodeAt(i)) | 0;
  }
  return (Math.abs(hash) % 2147483000) + 1;
}

async function ensureChannel(): Promise<void> {
  try {
    await LocalNotifications.createChannel({
      id: CHANNEL_ID,
      name: '질문 알림',
      description: '시간별 질문 리마인더',
      importance: 5,
      visibility: 1,
      vibration: true,
    });
  } catch {
    /* channels are Android-only / may already exist */
  }
}

async function nativeCancelAll(): Promise<void> {
  try {
    const pending = await LocalNotifications.getPending();
    if (pending.notifications.length) {
      await LocalNotifications.cancel({
        notifications: pending.notifications.map((n) => ({ id: n.id })),
      });
    }
  } catch {
    /* ignore */
  }
}

async function nativeScheduleAll(questions: Question[]): Promise<void> {
  persistSchedule(questions);
  await nativeCancelAll();
  await refreshPermissionState();
  if (nativePermissionCache !== 'granted' || !areNotificationsEnabled()) return;
  const enabled = questions.filter((q) => q.enabled);
  if (enabled.length === 0) return;
  await ensureChannel();
  await LocalNotifications.schedule({
    notifications: enabled.map((q) => {
      const [hour, minute] = q.time.split(':').map((v) => parseInt(v, 10));
      return {
        id: questionToId(q.id),
        title: NOTIFICATION_TITLE,
        body: `${q.time} 질문: ${q.text}`,
        channelId: CHANNEL_ID,
        // `on` with hour+minute repeats daily; allowWhileIdle fires in Doze.
        schedule: { on: { hour: hour || 0, minute: minute || 0 }, allowWhileIdle: true },
        extra: { questionId: q.id, scheduledTime: q.time },
      };
    }),
  });
}

// ---------- web implementation ----------

interface WebPeriodicSyncManager {
  register(tag: string, options?: { minInterval: number }): Promise<void>;
  unregister(tag: string): Promise<void>;
}
interface WebRegistrationWithSync extends ServiceWorkerRegistration {
  periodicSync?: WebPeriodicSyncManager;
}

const WEB_PERIODIC_TAG = 'apb-reminders';
let webTimers: number[] = [];

async function webGetRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    try {
      return await navigator.serviceWorker.ready;
    } catch {
      return null;
    }
  }
  return null;
}

function webMsUntilNext(time: string): number {
  const [h, m] = time.split(':').map((v) => parseInt(v, 10));
  const now = new Date();
  const next = new Date(now);
  next.setHours(h || 0, m || 0, 0, 0);
  if (next.getTime() <= now.getTime()) {
    next.setDate(next.getDate() + 1);
  }
  return next.getTime() - now.getTime();
}

async function webFireNotification(
  question: Pick<Question, 'id' | 'time' | 'text'>,
): Promise<void> {
  if (getPermissionState() !== 'granted') return;
  const options: NotificationOptions = {
    body: `${question.time} 질문: ${question.text}`,
    tag: `apb-${question.id}-${todayStr()}`,
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    requireInteraction: false,
    data: {
      questionId: question.id,
      scheduledTime: question.time,
      date: todayStr(),
      url: `/entry/${question.id}?source=notification`,
    },
  };
  const registration = await webGetRegistration();
  if (registration) {
    await registration.showNotification(NOTIFICATION_TITLE, options);
  } else {
    new Notification(NOTIFICATION_TITLE, options);
  }
}

function webClearTimers(): void {
  for (const id of webTimers) clearTimeout(id);
  webTimers = [];
}

function webArmOne(question: Question): void {
  const id = window.setTimeout(async () => {
    await webFireNotification(question);
    webArmOne(question);
  }, webMsUntilNext(question.time));
  webTimers.push(id);
}

async function webRegisterPeriodicSync(): Promise<void> {
  try {
    const registration = (await webGetRegistration()) as WebRegistrationWithSync | null;
    if (!registration?.periodicSync) return;
    const perms = navigator.permissions as Permissions & {
      query: (d: { name: PermissionName }) => Promise<PermissionStatus>;
    };
    try {
      const status = await perms.query({ name: 'periodic-background-sync' as PermissionName });
      if (status.state !== 'granted') return;
    } catch {
      /* permission name unknown — try anyway */
    }
    await registration.periodicSync.register(WEB_PERIODIC_TAG, {
      minInterval: 60 * 60 * 1000,
    });
  } catch {
    /* unsupported — in-app timers still work */
  }
}

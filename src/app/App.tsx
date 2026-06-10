import { useEffect } from 'react';
import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
  useNavigate,
} from 'react-router-dom';
import { useAppStore } from '../store/useAppStore';
import { onNotificationTap } from '../services/notificationService';
import { BottomNav } from '../components/BottomNav';
import { Loading } from '../components/Loading';
import { AppButton } from '../components/AppButton';
import { COLORS, theme } from '../styles/theme';
import { HomeScreen } from '../screens/HomeScreen';
import { EntryScreen } from '../screens/EntryScreen';
import { HistoryScreen } from '../screens/HistoryScreen';
import { StatsScreen } from '../screens/StatsScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { ExportScreen } from '../screens/ExportScreen';
import { APP_NAME } from '../utils/constants';

export function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AppShell />
    </BrowserRouter>
  );
}

function AppShell() {
  const init = useAppStore((s) => s.init);
  const initialized = useAppStore((s) => s.initialized);
  const error = useAppStore((s) => s.error);

  useEffect(() => {
    void init();
  }, [init]);

  if (error) return <ErrorView message={error} />;
  if (!initialized) return <Loading label="앱을 준비하는 중…" />;

  return (
    <>
      <NotificationListener />
      <Routes>
        <Route path="/entry/:questionId" element={<EntryScreen />} />
        <Route element={<TabLayout />}>
          <Route index element={<HomeScreen />} />
          <Route path="/history" element={<HistoryScreen />} />
          <Route path="/stats" element={<StatsScreen />} />
          <Route path="/export" element={<ExportScreen />} />
          <Route path="/settings" element={<SettingsScreen />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </>
  );
}

function TabLayout() {
  return (
    <div style={{ minHeight: '100dvh', paddingBottom: 76 }}>
      <Outlet />
      <BottomNav />
    </div>
  );
}

/** Listens for the service worker's notificationclick message and routes there. */
function NotificationListener() {
  const navigate = useNavigate();

  // Native (Capacitor) notification taps.
  useEffect(() => {
    return onNotificationTap((questionId) => {
      navigate(`/entry/${questionId}?source=notification`);
    });
  }, [navigate]);

  // Web service-worker notification clicks.
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    const handler = (event: MessageEvent) => {
      const data = event.data as { type?: string; questionId?: string } | null;
      if (data?.type === 'notification-click' && data.questionId) {
        navigate(`/entry/${data.questionId}?source=notification`);
      }
    };
    navigator.serviceWorker.addEventListener('message', handler);
    return () => navigator.serviceWorker.removeEventListener('message', handler);
  }, [navigate]);

  return null;
}

function ErrorView({ message }: { message: string }) {
  return (
    <div
      style={{
        minHeight: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 16,
        padding: 24,
        textAlign: 'center',
      }}
    >
      <div style={{ fontSize: 40 }}>⚠️</div>
      <h1 style={{ margin: 0, fontSize: theme.font.lg }}>{APP_NAME}</h1>
      <p style={{ color: COLORS.subText, fontSize: theme.font.sm, lineHeight: 1.7, maxWidth: 360 }}>
        앱을 시작하는 중 문제가 발생했어요.
        <br />
        {message}
      </p>
      <AppButton onClick={() => window.location.reload()}>다시 시도</AppButton>
    </div>
  );
}

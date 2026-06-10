import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.autopilotbreaker.app',
  appName: '내 생각대로 살기',
  webDir: 'dist',
  backgroundColor: '#0F1115',
  plugins: {
    LocalNotifications: {
      iconColor: '#F5C542',
    },
  },
};

export default config;

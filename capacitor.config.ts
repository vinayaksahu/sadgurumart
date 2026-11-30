import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.sgmmart.app',
  appName: 'SGM Mart',
  webDir: 'public',
  server: {
    // When live on production, points to the live e-commerce web platform
    url: process.env.CAPACITOR_SERVER_URL || 'https://sadgurumart.com',
    cleartext: false,
    androidScheme: 'https',
  },
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
};

export default config;

import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.sgmmart.app',
  appName: 'SGM Mart',
  webDir: 'public',
  server: {
    // When live on production, points directly to the canonical web platform URL
    url: process.env.CAPACITOR_SERVER_URL || 'https://www.sadgurumart.com',
    cleartext: false,
    androidScheme: 'https',
    // Ensures all SGM Mart links stay inside the native app WebView instead of opening Chrome
    allowNavigation: [
      'sadgurumart.com',
      '*.sadgurumart.com',
      'www.sadgurumart.com'
    ]
  },
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
};

export default config;

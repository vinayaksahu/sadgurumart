import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.sgmmart.app',
  appName: 'SGM Mart',
  webDir: 'public',
  server: {
    // Points directly to the Play Store / Mobile App clean entry route (/app)
    url: process.env.CAPACITOR_SERVER_URL || 'https://www.sadgurumart.com/app',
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

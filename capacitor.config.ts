import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.edai.app',
  appName: 'e-Dai',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  plugins: {
    CapacitorSQLite: {
      iosDatabaseLocation: 'Library/CapacitorDatabase',
      iosIsEncryption: true,
      iosKeychainPrefix: 'edai',
      iosBiometric: {
        biometricAuth: false,
        biometricTitle: 'e-Dai',
      },
      androidIsEncryption: true,
      androidBiometric: {
        biometricAuth: false,
        biometricTitle: 'e-Dai',
        biometricSubTitle: 'Accesso ai dati locali',
      },
    },
  },
};

export default config;

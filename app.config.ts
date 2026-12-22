import type { ExpoConfig } from 'expo/config';

const config: ExpoConfig = {
  name: 'Bingus',
  slug: 'bingus',
  scheme: 'bingus',
  version: '1.0.0',
  orientation: 'portrait',
  userInterfaceStyle: 'light',
  icon: './assets/icono.png',
  android: {
    package: 'io.github.pabloaixa.bingus',
    // Cada APK publicado necesita un número mayor que el anterior para poder actualizarse.
    versionCode: Number(process.env.NUMERO_VERSION ?? 1),
    adaptiveIcon: { foregroundImage: './assets/icono-adaptable.png', backgroundColor: '#1F1B4D' },
  },
  web: { output: 'single', favicon: './assets/icono.png' },
  plugins: ['expo-router', 'expo-status-bar'],
  // En GitHub Pages la web vive en /bingus; en local, en la raíz.
  experiments: { typedRoutes: true, baseUrl: process.env.RUTA_BASE ?? '' },
};

export default config;

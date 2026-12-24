import type { ExpoConfig } from 'expo/config';

// Al publicar, GitHub pone aquí el número de la versión: es el mismo que lleva la descarga.
const numero = Number(process.env.NUMERO_VERSION ?? 0);

const config: ExpoConfig = {
  name: 'Bingus',
  slug: 'bingus',
  scheme: 'bingus',
  version: `1.0.${numero}`,
  orientation: 'portrait',
  userInterfaceStyle: 'light',
  icon: './assets/icono.png',
  android: {
    package: 'io.github.pabloaixa.bingus',
    // Cada APK publicado necesita un número mayor que el anterior para poder actualizarse.
    versionCode: Math.max(numero, 1),
    // Para instalar las versiones nuevas desde la propia app.
    permissions: ['REQUEST_INSTALL_PACKAGES'],
    adaptiveIcon: { foregroundImage: './assets/icono-adaptable.png', backgroundColor: '#FFCB3D' },
  },
  web: { output: 'single', favicon: './assets/icono.png' },
  plugins: [
    'expo-router',
    'expo-status-bar',
    ['expo-splash-screen', { backgroundColor: '#FFCB3D', android: { drawable: { icon: './assets/arranque.xml' } } }],
    'expo-localization',
    ['expo-image-picker', { cameraPermission: 'Para hacer tu foto o la del grupo.', microphonePermission: false }],
  ],
  // En GitHub Pages la web vive en /bingus; en local, en la raíz.
  experiments: { typedRoutes: true, baseUrl: process.env.RUTA_BASE ?? '' },
};

export default config;

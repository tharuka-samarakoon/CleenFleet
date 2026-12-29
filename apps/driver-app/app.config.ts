import type { ExpoConfig } from 'expo/config'

const mapsKey = process.env.GOOGLE_MAPS_ANDROID_KEY
const config: ExpoConfig = {
  name: 'CleenFleet Driver', slug: 'cleenfleet-driver', scheme: 'cleenfleet-driver', version: '1.0.0', orientation: 'portrait', userInterfaceStyle: 'automatic',
  icon: './assets/icon.png',
  ios: { bundleIdentifier: 'lk.cleenfleet.driver', supportsTablet: true },
  android: { package: 'lk.cleenfleet.driver', adaptiveIcon: { foregroundImage: './assets/adaptive-icon.png', backgroundColor: '#14532d' } },
  web: { bundler: 'metro', output: 'single', favicon: './assets/favicon.png' },
  plugins: [
    // One bundle, so every page still opens in the browser demo when the network drops.
    ['expo-router', { asyncRoutes: false }],
    ['expo-image-picker', { cameraPermission: 'Takes your check-in photo and stop photos.', photosPermission: 'Adds a photo to a stop or a drop-off.' }],
    ['expo-local-authentication', { faceIDPermission: 'Confirms it is you before the shift.' }],
    ['expo-location', { locationWhenInUsePermission: 'Shares the truck position while you are on duty.' }],
    // Expo Go needs no key. An APK does: see docs/SETUP.md.
    ...(mapsKey ? [['react-native-maps', { androidGoogleMapsApiKey: mapsKey }] as [string, unknown]] : []),
  ] as ExpoConfig['plugins'],
}
export default config

import type { ExpoConfig } from 'expo/config'

const mapsKey = process.env.GOOGLE_MAPS_ANDROID_KEY
const config: ExpoConfig = {
  name: 'CleenFleet', slug: 'cleenfleet-resident', scheme: 'cleenfleet-resident', version: '1.0.0', orientation: 'portrait', userInterfaceStyle: 'automatic',
  icon: './assets/icon.png',
  ios: { bundleIdentifier: 'lk.cleenfleet.resident', supportsTablet: true },
  android: { package: 'lk.cleenfleet.resident', adaptiveIcon: { foregroundImage: './assets/adaptive-icon.png', backgroundColor: '#ffffff' } },
  web: { bundler: 'metro', output: 'single', favicon: './assets/favicon.png' },
  plugins: [
    ['expo-router', { asyncRoutes: false }],
    ['expo-location', { locationWhenInUsePermission: 'Used once to place your home on the map.' }],
    ['expo-image-picker', { cameraPermission: 'Take a photo of the problem.', photosPermission: 'Choose a photo of the problem.' }],
    ['expo-calendar', { calendarPermission: 'Adds your pickup days to your calendar.' }],
    'expo-notifications',
    // Expo Go needs no key. An APK does: see docs/SETUP.md.
    ...(mapsKey ? [['react-native-maps', { androidGoogleMapsApiKey: mapsKey }] as [string, unknown]] : []),
  ] as ExpoConfig['plugins'],
}
export default config

import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter'
import { Manrope_700Bold, Manrope_800ExtraBold } from '@expo-google-fonts/manrope'
import { must } from '@cleenfleet/shared'
import type { Role } from '@cleenfleet/types'
import { AppProvider, Btn, db, Empty, Phone, Screen, signOut, Splash, toast, Toasts, useApp, useSession, useTabs } from '@cleenfleet/ui'
import { useFonts } from 'expo-font'
import { router, Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { LayoutDashboard, List, Map, TriangleAlert, Truck, User, WifiOff } from 'lucide-react-native'
import { useEffect } from 'react'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { DriverData, useDriver } from '../lib/data'

export default function Root() {
  const [fonts] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Manrope_700Bold, Manrope_800ExtraBold })
  return <SafeAreaProvider><AppProvider><Phone>{fonts && <Gate />}<Toasts /></Phone></AppProvider></SafeAreaProvider>
}
const Wait = () => { const { x } = useApp(); return <Splash tag={x('DRIVER APP', 'රියදුරු ඇප්', 'ஓட்டுநர் செயலி')} tagIcon={Truck} /> }
function Gate() {
  const id = useSession(), { isDark, sun, t } = useApp()
  useEffect(() => {
    if (id) must<{ role: Role }>(db.from('profiles').select('role').eq('id', id).single() as never).then((p) => { if (p.role !== 'driver') { signOut(); toast(t('wrongApp'), undefined, undefined, true) } }).catch(() => {})
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps
  if (id === undefined) return <Wait />
  return <><StatusBar style={isDark && !sun ? 'light' : 'dark'} />{id ? <DriverData userId={id} key={id}><Inside /></DriverData> : <Pages />}</>
}
function Inside() {
  const { w, error, reload } = useDriver(), { x, t } = useApp()
  useTabs({
    pill: true, go: (href) => router.dismissTo(href as '/'),
    items: () => [{ id: 'home', href: '/', label: x('Home', 'මුල් පිටුව', 'முகப்பு'), icon: LayoutDashboard }, { id: 'map', href: '/map', label: x('Map', 'සිතියම', 'வரைபடம்'), icon: Map }, { id: 'stops', href: '/stops', label: x('Stops', 'නැවතුම්', 'நிறுத்தம்'), icon: List }, { id: 'report', href: '/report', label: x('Report', 'දන්වන්න', 'அறிவி'), icon: TriangleAlert }, { id: 'profile', href: '/profile', label: x('Profile', 'පැතිකඩ', 'சுயவிவரம்'), icon: User }],
  })
  if (w) return <Pages signedIn />
  return error ? <Screen><Empty icon={WifiOff} tone="amber" title={t('needSignal')}><Btn title={t('retry')} onPress={reload} /><Btn kind="text" title={t('logout')} onPress={signOut} /></Empty></Screen> : <Wait />
}
const OUT = ['login', 'forgot'], IN = ['face', 'verified', 'duty', 'truck', 'waste', 'map', 'stops', 'stop/[id]', 'note', 'done', 'report', 'delay', 'delayed', 'lost', 'book', 'unit', 'battery', 'checkin', 'handover', 'dropoff', 'finished', 'profile', 'settings', 'password', 'notices', 'extra/[id]', 'demo']
function Pages({ signedIn = false }: { signedIn?: boolean }) {
  const { c } = useApp(), driver = useDriver()
  const canPrepare = signedIn && driver?.w?.check?.status === 'passed' && !!driver.w.route && !!driver.w.truck
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg }, animation: 'fade' }}>
      <Stack.Screen name="index" />
      <Stack.Protected guard={!signedIn}>{OUT.map((n) => <Stack.Screen key={n} name={n} />)}</Stack.Protected>
      <Stack.Protected guard={canPrepare}>
        <Stack.Screen name="crew" />
        <Stack.Screen name="check" />
        <Stack.Screen name="location" />
      </Stack.Protected>
      <Stack.Protected guard={signedIn}>{IN.map((n) => <Stack.Screen key={n} name={n} />)}</Stack.Protected>
    </Stack>
  )
}

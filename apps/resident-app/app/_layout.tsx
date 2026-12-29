import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter'
import { Manrope_700Bold, Manrope_800ExtraBold } from '@expo-google-fonts/manrope'
import { must } from '@cleenfleet/shared'
import type { Role } from '@cleenfleet/types'
import { AppProvider, db, Phone, signOut, Splash, toast, Toasts, useApp, useSession, useTabs } from '@cleenfleet/ui'
import { useFonts } from 'expo-font'
import { router, Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { Calendar, FileText, House, Navigation, User } from 'lucide-react-native'
import { useEffect } from 'react'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { ResidentData, useResident } from '../lib/data'

export default function Root() {
  const [fonts] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Manrope_700Bold, Manrope_800ExtraBold })
  return <SafeAreaProvider><AppProvider><Phone>{fonts && <Gate />}<Toasts /></Phone></AppProvider></SafeAreaProvider>
}
function Gate() {
  const id = useSession(), { isDark, t } = useApp()
  useEffect(() => {
    if (id) must<{ role: Role }>(db.from('profiles').select('role').eq('id', id).single() as never).then((p) => { if (p.role !== 'resident') { signOut(); toast(t('wrongApp'), undefined, undefined, true) } }).catch(() => {})
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps
  if (id === undefined) return <Splash />
  return <><StatusBar style={isDark ? 'light' : 'dark'} />{id ? <ResidentData userId={id} key={id}><Inside /></ResidentData> : <Pages />}</>
}
function Inside() {
  const r = useResident(), { x } = useApp(), waiting = r.reports.data?.some((c) => c.status === 'resolved' && c.confirmed == null)
  useTabs({
    items: () => [
      { id: 'home', href: '/', label: x('Home', 'මුල් පිටුව', 'முகப்பு'), icon: House }, { id: 'track', href: '/track', label: x('Track', 'ට්‍රක් එක', 'வண்டி'), icon: Navigation }, { id: 'schedule', href: '/schedule', label: x('Schedule', 'දින', 'அட்டவணை'), icon: Calendar },
      { id: 'reports', href: '/reports', label: x('Reports', 'පැමිණිලි', 'புகார்கள்'), icon: FileText, dot: waiting }, { id: 'profile', href: '/profile', label: x('Profile', 'පැතිකඩ', 'சுயவிவரம்'), icon: User },
    ],
    go: (href) => router.dismissTo(href as '/'),
  })
  return r.home.data ? <Pages signedIn needsHome={r.home.data.needs_home} /> : <Splash />
}
const OUT = ['login', 'welcome', 'register', 'verify', 'forgot', 'reset'], IN = ['track', 'truck', 'near', 'spotted', 'schedule', 'week', 'collection', 'guide/index', 'guide/[waste]', 'tips', 'reports', 'report', 'complaint/[id]', 'profile', 'edit', 'alerts', 'settings', 'history', 'help', 'notices']
function Pages({ signedIn = false, needsHome = false }: { signedIn?: boolean; needsHome?: boolean }) {
  const { c } = useApp()
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg }, animation: 'fade' }}>
      <Stack.Screen name="index" />
      <Stack.Protected guard={!signedIn}>{OUT.map((n) => <Stack.Screen key={n} name={n} />)}</Stack.Protected>
      <Stack.Protected guard={signedIn && !needsHome}>{IN.map((n) => <Stack.Screen key={n} name={n} />)}</Stack.Protected>
      <Stack.Protected guard={signedIn}><Stack.Screen name="area" /></Stack.Protected>
      <Stack.Screen name="legal" />
    </Stack>
  )
}

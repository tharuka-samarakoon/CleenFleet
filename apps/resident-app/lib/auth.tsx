import { T, useApp } from '@cleenfleet/ui'
import { router } from 'expo-router'
import { ArrowLeft } from 'lucide-react-native'
import { useEffect, useState } from 'react'
import { Pressable, View } from 'react-native'

export const goBack = (to: '/login' | '/' | '/profile' | '/reports' | '/schedule' | '/track' = '/') => (router.canGoBack() ? router.back() : router.replace(to))
/** Round white button at the top of the sign-in pages. */
export const RoundBack = ({ onPress }: { onPress: () => void }) => { const { c, t } = useApp(); return <Pressable accessibilityRole="button" accessibilityLabel={t('back')} onPress={onPress} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.card, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center' }}><ArrowLeft size={20} color={c.ink} /></Pressable> }
export function Terms({ lead, s = 12, center = true }: { lead: string; s?: number; center?: boolean }) {
  const { c, x } = useApp()
  return <T s={s} center={center} color={c.muted}>{lead} <T f="I5" s={s} color={c.accent} accessibilityRole="link" onPress={() => router.push('/legal')} style={{ textDecorationLine: 'underline' }}>{x('Terms of Service and Privacy Policy', 'සේවා කොන්දේසි සහ පෞද්ගලිකත්ව ප්‍රතිපත්තිය', 'சேவை விதிமுறைகள், தனியுரிமைக் கொள்கை')}</T></T>
}
export function Steps({ at }: { at: number }) { const { c } = useApp(); return <View style={{ flexDirection: 'row', gap: 6 }}>{[1, 2, 3].map((n) => <View key={n} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: n <= at ? c.accent : c.dash }} />)}</View> }
/** Seconds left before a new code can be asked for. */
export function useWait(from = 60): [number, () => void] {
  const [left, set] = useState(from)
  useEffect(() => { if (left <= 0) return; const k = setTimeout(() => set(left - 1), 1000); return () => clearTimeout(k) }, [left])
  return [left, () => set(from)]
}
/** Kept between the sign-up pages, never saved on the phone. */
export const draft = { name: '', email: '', password: '' }

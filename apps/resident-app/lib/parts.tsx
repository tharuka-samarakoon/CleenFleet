import type { ResidentHome } from '@cleenfleet/types'
import { clock, dayMonth } from '@cleenfleet/shared'
import { Dot, Place, Row, T, useApp } from '@cleenfleet/ui'
import { WifiOff } from 'lucide-react-native'
import { View } from 'react-native'
import { useMemo } from 'react'
import { useResident } from './data'

export const areaText = (h: ResidentHome) => [h.route.area, h.route.ward].filter(Boolean).join(' • ')
export function Area() { const { home } = useResident(); return <Place text={areaText(home.data!)} /> }
export const minsTo = (eta: string) => Math.max(1, Math.round((new Date(eta).getTime() - Date.now()) / 60000))
export const far = (m: number, miles: boolean) => miles ? (m < 322 ? `${Math.round(m * 1.09361 / 10) * 10} yd` : `${(m / 1609.34).toFixed(1)} mi`) : m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1)} km`
export function Offline() {
  const { c, x } = useApp(), { home } = useResident()
  return home.offline ? <View accessibilityRole="alert" style={{ flexDirection: 'row', gap: 8, alignItems: 'center', paddingHorizontal: 20, paddingVertical: 10, backgroundColor: c.amberBg }}><WifiOff size={18} color={c.amber} /><T f="I6" s={13} color={c.amber} style={{ flex: 1 }}>{x("You're offline", 'සම්බන්ධතාව නෑ', 'இணைப்பு இல்லை')}{home.at ? x(` • showing info saved at ${clock(new Date(home.at))}`, ` • ${clock(new Date(home.at))} ට සුරැකි තොරතුරු`, ` • ${clock(new Date(home.at))} இல் சேமித்தவை`) : ''}</T></View> : null
}
/** The two-tone note with an icon, used for tips. */
export const Tip = ({ icon, title, text }: { icon: Parameters<typeof Dot>[0]['icon']; title: string; text: string }) => { const { c } = useApp(); return <View style={{ borderRadius: 16, padding: 14, backgroundColor: c.soft }}><Row><Dot icon={icon} size={40} bg={c.card} /><View style={{ flex: 1 }}><T f="M7" s={14}>{title}</T><T s={13} color={c.muted}>{text}</T></View></Row></View> }

export const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
/** Days from today: 0 is today, 1 tomorrow. */
export const daysTo = (d: Date) => Math.round((new Date(dayKey(d)).getTime() - new Date(dayKey(new Date())).getTime()) / 864e5)
export function useWhen() {
  const { x, lang } = useApp()
  return (d: Date) => { const n = daysTo(d); return n === 0 ? x('Today', 'අද', 'இன்று') : n === 1 ? x('Tomorrow', 'හෙට', 'நாளை') : n === -1 ? x('Yesterday', 'ඊයේ', 'நேற்று') : dayMonth(lang, d) }
}
/** The next pickup at this home. Today counts until the crew has been. */
export function useNext() {
  const { days, home } = useResident(), h = home.data!, waiting = ['scheduled', 'onway', 'near'].includes(h.state)
  return useMemo(() => days.find((d, i) => d.slot && (i > 0 || waiting)) ?? null, [days, waiting])
}
export const spanShort = (a: string, b: string) => `${a.slice(0, 5)} – ${b.slice(0, 5)}`
/** Monday to Sunday of the week that holds this day. */
export const weekOf = (d: Date) => { const m = new Date(d); m.setHours(12, 0, 0, 0); m.setDate(m.getDate() - ((m.getDay() + 6) % 7)); return Array.from({ length: 7 }, (_, i) => { const x = new Date(m); x.setDate(m.getDate() + i); return x }) }

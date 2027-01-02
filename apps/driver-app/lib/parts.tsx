import { clock, type Tone } from '@cleenfleet/shared'
import type { PickupStatus } from '@cleenfleet/types'
import { Btn, Card, Dot, Head, initials, Label, Line, Logo, Row, Screen, T, Tag, toast, useApp } from '@cleenfleet/ui'
import { router } from 'expo-router'
import { ArrowLeft, Ban, Bell, Check, ChevronRight, CircleCheck, CloudUpload, MapPin, Navigation, Radio, WifiOff, X, type LucideIcon } from 'lucide-react-native'
import type { ComponentProps, ReactNode } from 'react'
import { Linking, Pressable, View } from 'react-native'
import { useDriver, type Mark } from './data'

export const goBack = (to: string = '/') => (router.canGoBack() ? router.back() : router.replace(to as '/'))
export const navigateTo = (p: { lat: number; lng: number }) => Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}&travelmode=driving`)
export const spanShort = (a: string, b: string) => `${a.slice(0, 5)} – ${b.slice(0, 5)}`
export const span = (ms: number) => { const m = Math.max(0, Math.round(ms / 60000)); return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} m` }
export function useCall() { const { x } = useApp(), d = useDriver(), phone = d?.w?.council.phone; return () => { if (phone) Linking.openURL(`tel:${phone.replace(/\s/g, '')}`).catch(() => {}); else toast(x('No phone number saved for the depot', 'ඩිපෝවේ අංකයක් නෑ', 'டிப்போ எண் இல்லை'), undefined, undefined, true) } }

export const look: Record<PickupStatus, { icon: LucideIcon; tone: Tone; hero: LucideIcon; name: [string, string, string] }> = {
  collected: { icon: Check, hero: CircleCheck, tone: 'green', name: ['Collected', 'ගත්තා', 'சேகரிக்கப்பட்டது'] }, skipped: { icon: Ban, hero: Ban, tone: 'amber', name: ['Skipped', 'මඟහැරියා', 'தவிர்க்கப்பட்டது'] }, blocked: { icon: X, hero: X, tone: 'red', name: ['Blocked', 'අවහිරයි', 'தடை'] },
}
/** Main buttons in the driver app are a little rounder than in the resident app. */
export const B = (p: ComponentProps<typeof Btn>) => <Btn r={14} {...p} />
export const Chip = (p: ComponentProps<typeof Tag>) => <Tag s={11} dot={!p.icon} {...p} />
export function Duty() {
  const { x } = useApp(), d = useDriver()
  if (d.active && d.offline) return <Chip tone="amber" icon={WifiOff} text={x('Offline · On duty', 'සම්බන්ධ නෑ · රාජකාරියේ', 'இணைப்பில்லை · பணியில்')} />
  if (d.active && d.gps.demo) return <Chip tone="amber" icon={Radio} text={x('Demo · On duty', 'ආදර්ශ · රාජකාරියේ', 'மாதிரி · பணியில்')} />
  return d.active ? <Chip icon={Radio} text={x('Live · On duty', 'සජීවී · රාජකාරියේ', 'நேரலை · பணியில்')} /> : <Chip tone="grey" text={x('Off duty', 'රාජකාරියේ නෑ', 'பணியில் இல்லை')} />
}
export const Bar = ({ title, sub, chip, to = '/', back = true }: { title: string; sub?: string; chip?: ReactNode; to?: string; back?: boolean }) => <Head box size={19} title={title} sub={sub} back={back ? () => goBack(to) : undefined} right={chip} />
export function LogoBar({ chip }: { chip?: ReactNode }) {
  const { c, x } = useApp(), d = useDriver()
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12, backgroundColor: c.card }}>
    <View style={{ width: 36, height: 36, borderRadius: 10, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center' }}><Logo w={32} /></View><T f="M8" s={18} color={c.accent} style={{ flex: 1 }}>CleenFleet</T>{chip ?? <Duty />}
    <Pressable accessibilityRole="button" accessibilityLabel={x('Notifications', 'දැනුම්දීම්', 'அறிவிப்புகள்')} hitSlop={6} onPress={() => router.push('/notices')} style={{ width: 36, height: 36, borderRadius: 12, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center' }}><Bell size={18} color={c.ink} />{d.unread > 0 && <View style={{ position: 'absolute', top: 7, right: 8, width: 8, height: 8, borderRadius: 4, backgroundColor: '#dc2626' }} />}</Pressable>
  </View>
}
/** Tall header for the pages that wait for a shift. */
export function Plain({ title, sub }: { title: string; sub?: string }) {
  const { c } = useApp()
  return <View style={{ gap: 6, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 14, backgroundColor: c.card }}><Row gap={8}><Logo w={32} /><T f="M7" s={15} color={c.accent}>CleenFleet</T></Row><T f="M7" s={24} accessibilityRole="header">{title}</T>{sub && <T s={13} color={c.muted}>{sub}</T>}</View>
}
export const Facts = ({ title, chip, lines, dashed, children }: { title?: string; chip?: ReactNode; lines: [string, string | ReactNode][]; dashed?: boolean; children?: ReactNode }) => {
  const { c } = useApp()
  return <Card style={[{ gap: 2 }, dashed && { borderStyle: 'dashed', borderColor: c.ink, borderWidth: 1.5 }]}>{title && <Row style={{ justifyContent: 'space-between', paddingBottom: 4 }}><Label color={c.accent}>{title}</Label>{chip}</Row>}{children}{lines.map(([k, v], i) => typeof v === 'string' ? <Line key={k} k={k} v={v} first={!i} /> : <Line key={k} k={k} first={!i}>{v}</Line>)}</Card>
}
/** Card with a round picture, two lines and an arrow. */
export function Tap({ icon, title, sub, onPress, right, off, on, tone }: { icon: LucideIcon; title: string; sub?: string; onPress?: () => void; right?: ReactNode; off?: boolean; on?: boolean; tone?: Tone }) {
  const { c } = useApp()
  return <Card pad={13} label={title} onPress={off ? undefined : onPress} style={[off && { opacity: 0.5 }, on && { borderWidth: 2, borderColor: c.accent, backgroundColor: c.soft }]}><Row><Dot icon={icon} size={40} tone={tone} /><View style={{ flex: 1 }}><T f="I7" s={15}>{title}</T>{sub && <T s={12} color={c.muted}>{sub}</T>}</View>{right ?? (onPress && <ChevronRight size={18} color={c.muted} />)}</Row></Card>
}
/** Stops as a list. With onPress each one can be opened. */
export function StopRows({ list, onPress, now, tag }: { list: Mark[]; onPress?: (s: Mark) => void; now?: string; tag?: string }) {
  const { c, x } = useApp()
  return <Card pad={6}>{list.map((s) => { const l = s.status && look[s.status], on = s.id === now, sub = l ? `${x(...l.name)}${s.at ? ` · ${clock(s.at)}` : ''}${s.queued ? x(' · waiting to send', ' · යවන්න තියෙනවා', ' · அனுப்பக் காத்திருக்கிறது') : ''}` : on ? tag ?? x('In progress · tap to update', 'දැන් · ඔබන්න', 'நடப்பில் · தட்டவும்') : x('Pending', 'ඉතිරියි', 'நிலுவை'); return (
    <Pressable key={s.id} accessibilityRole="button" accessibilityLabel={`${s.seq} ${s.name}, ${sub}`} disabled={!onPress} onPress={() => onPress?.(s)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: 10, borderRadius: 12, backgroundColor: on ? c.soft : 'transparent' }}>
      {l ? <Dot icon={l.icon} size={26} w={15} bg={s.status === 'collected' ? c.go : c[l.tone]} fg="#fff" /> : on ? <Dot icon={Navigation} size={26} w={14} bg={c.brand} fg={c.onBrand} /> : <Dot icon={MapPin} size={26} w={14} />}
      <View style={{ flex: 1 }}><T f="I7">{x('Stop', 'නැවතුම', 'நிறுத்தம்')} #{s.seq} · {s.name}</T><T s={12} color={c.muted}>{sub}</T></View>
      {l ? <Chip tone={l.tone} text={s.status === 'collected' ? x('Done', 'හරි', 'முடிந்தது') : x(...l.name)} /> : on && <Chip bg="transparent" fg={c.accent} text={x('Now', 'දැන්', 'இப்போது')} />}
    </Pressable>) })}</Card>
}
/** Thin lines under the header: no signal, or stops still to send. */
export function Strips() {
  const { c, x } = useApp(), d = useDriver()
  const strip = (Icon: LucideIcon, text: string, bg: string, fg: string) => <View accessibilityRole="alert" style={{ flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', padding: 8, backgroundColor: bg }}><Icon size={15} color={fg} /><T f="I6" s={12} color={fg}>{text}</T></View>
  return <>{d.offline && strip(WifiOff, x("No signal · keep working, it's saved here", 'සිග්නල් නෑ · වැඩ කරන්න, මෙතන සේව් වෙනවා', 'சிக்னல் இல்லை · இங்கே சேமிக்கப்படும்'), c.amberBg, c.amber)}{!d.offline && d.waiting > 0 && strip(CloudUpload, x(`Sending ${d.waiting} stops`, `නැවතුම් ${d.waiting}ක් යවනවා`, `${d.waiting} நிறுத்தங்கள் அனுப்பப்படுகின்றன`), c.blueBg, c.blue)}</>
}
export const areaOf = (r: { area: string; ward: string } | null | undefined) => (r ? [r.area, r.ward].filter(Boolean).join(' · ') : '')
/** Shown on the map, stops and report pages before or after the shift. */
export function OffDuty({ title, text, doneTitle, doneText, tab, children }: { title: string; text: string; doneTitle?: string; doneText?: string; tab: string; children?: ReactNode }) {
  const { x } = useApp(), d = useDriver(), r = d.w!.route
  const ended = d.trip?.status === 'completed'
  const heading = ended ? (doneTitle ?? title) : title
  const body = ended ? (doneText ?? x("Today's shift is closed. Review your shift summary from the dashboard.", 'අද වැඩ අවසන්. මුල් පිටුවෙන් අද සාරාංශය බලන්න පුළුවන්.', 'இன்றைய பணி முடிந்தது. முகப்பில் சுருக்கத்தைப் பார்க்கலாம்.')) : text
  return (
    <Screen tab={tab} head={<Plain title={heading} sub={r ? `${x('Route', 'මාර්ගය', 'பாதை')} ${r.code} · ${r.area}` : undefined} />} strip={<Strips />}>
      <Card style={{ gap: 10 }}><T s={14}>{body}</T>{children}</Card>
      {d.finished ? <B kind="line" title={x('View shift summary', 'අද වැඩ සාරාංශය', 'பணிச் சுருக்கம்')} onPress={() => router.push('/finished')} /> : (r && d.w!.slot && d.w!.check?.status === 'passed' && !d.trip && <B disabled={d.offline} title={x('Start duty', 'රාජකාරිය අරඹන්න', 'பணியைத் தொடங்கு')} onPress={() => router.push('/crew')} />)}
      <B kind="plain" title={x('Back to dashboard', 'මුල් පිටුවට', 'முகப்புக்கு')} onPress={() => router.dismissTo('/')} />
    </Screen>
  )
}
/** Round white button at the top of the sign-in pages. */
export const RoundBack = ({ onPress }: { onPress: () => void }) => { const { c, t } = useApp(); return <Pressable accessibilityRole="button" accessibilityLabel={t('back')} onPress={onPress} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.card, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center' }}><ArrowLeft size={20} color={c.ink} /></Pressable> }
export const Initials = ({ name, size = 44 }: { name: string; size?: number }) => { const { c } = useApp(); return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: c.soft, alignItems: 'center', justifyContent: 'center' }}><T f="M8" s={size * 0.36} color={c.accent}>{initials(name)}</T></View> }

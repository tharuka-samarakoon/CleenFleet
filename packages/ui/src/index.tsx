import type { Tone } from '@cleenfleet/shared'
import { LANGS } from '@cleenfleet/shared'
import { ArrowLeft, ArrowRight, Check, ChevronDown, ChevronLeft, ChevronRight, Eye, EyeOff, Info, MapPin, Search, X, type LucideIcon } from 'lucide-react-native'
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react'
import { ActivityIndicator, Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type PressableProps, type StyleProp, type TextInputProps, type TextProps, type TextStyle, type ViewStyle } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { SvgXml } from 'react-native-svg'
import { db, isLocal, localUrl } from './client'
import { drawings, type Drawing } from './drawings'
import { useApp } from './theme'

export * from './theme'
export * from './client'
export * from './photo'
export { default as Map } from './Map'

export const art = {
  logo: require('../assets/logo.png'), logoDark: require('../assets/logo-dark.png'), splash: require('../assets/splash.webp'), city: require('../assets/ob-city.webp'), bins: require('../assets/ob-bins.webp'), track: require('../assets/ob-track.webp'), leaves: require('../assets/leaves.webp'), recycleTop: require('../assets/recycle-top.webp'), truck: require('../assets/truck-photo.webp'),
  wet: require('../assets/bin-wet.webp'), recycle: require('../assets/bin-recycle.webp'), general: require('../assets/bin-general.webp'), tharuka: require('../assets/demo-tharuka.webp'), kasun: require('../assets/demo-kasun.webp'),
}
export const Draw = ({ name, w, h, tint }: { name: Drawing; w: number; h?: number; tint?: string }) => <SvgXml xml={tint ? drawings[name].replace(/#0F172A|"white"/g, (m) => (m === '"white"' ? `"${tint}"` : tint)) : drawings[name]} width={w} height={h ?? w} />

// Fonts as in Figma: Manrope for headings, Inter for the rest.
const FONT = { M8: 'Manrope_800ExtraBold', M7: 'Manrope_700Bold', I4: 'Inter_400Regular', I5: 'Inter_500Medium', I6: 'Inter_600SemiBold', I7: 'Inter_700Bold' } as const
export type Font = keyof typeof FONT
/** Text: f is the font, s the size. T s={20} f="M8" is Manrope ExtraBold 20. */
export function T({ f = 'I4', s = 14, h, color, center, style, ...p }: TextProps & { f?: Font; s?: number; h?: number; color?: string; center?: boolean }) {
  const { c } = useApp()
  return <Text maxFontSizeMultiplier={1.35} {...p} style={[{ fontFamily: FONT[f], fontSize: s, lineHeight: h ?? Math.round(s * (f[0] === 'M' ? 1.32 : 1.42)), color: color ?? c.ink }, center && { textAlign: 'center' }, style]} />
}
/** Small capital label above a group. */
export const Label = ({ children, color }: { children: string; color?: string }) => { const { c } = useApp(); return <T f="I7" s={12} color={color ?? c.faint} style={{ letterSpacing: 0.5 }}>{children.toUpperCase()}</T> }
export const Row = ({ children, style, gap = 12 }: { children: ReactNode; style?: StyleProp<ViewStyle>; gap?: number }) => <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>
const shadow = Platform.select({ web: { boxShadow: '0 1px 3px rgba(15,23,42,.10)' } as ViewStyle, default: { elevation: 1, shadowColor: '#0f172a', shadowOpacity: 0.08, shadowRadius: 3, shadowOffset: { width: 0, height: 1 } } as ViewStyle })

export function Card({ children, style, onPress, label, pad = 16 }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; label?: string; pad?: number }) {
  const { c } = useApp()
  const base: ViewStyle = { backgroundColor: c.card, borderColor: c.line, borderWidth: 1, borderRadius: 16, padding: pad, ...shadow }
  return onPress ? <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [base, style, pressed && { opacity: 0.75 }]}>{children}</Pressable> : <View style={[base, style]}>{children}</View>
}
export type BtnKind = 'main' | 'line' | 'plain' | 'soft' | 'red' | 'redline' | 'text'
/** main: green. line: green outline. plain: quiet outline. red: ends something. */
export function Btn({ title, icon: Icon, after: After, kind = 'main', busy, h = 52, r = 12, s = 16, style, ...p }: Omit<PressableProps, 'style'> & { title: string; icon?: LucideIcon; after?: LucideIcon; kind?: BtnKind; busy?: boolean; h?: number; r?: number; s?: number; style?: StyleProp<ViewStyle> }) {
  const { c } = useApp(), off = p.disabled || busy
  const bg = { main: c.brand, line: c.card, plain: c.card, soft: c.greenBg, red: '#dc2626', redline: c.card, text: 'transparent' }[kind], fg = { main: c.onBrand, line: c.accent, plain: c.ink, soft: c.accent, red: '#fff', redline: c.red, text: c.accent }[kind]
  return (
    <Pressable accessibilityRole="button" {...p} disabled={off} style={({ pressed }) => [{ minHeight: h, borderRadius: r, paddingHorizontal: 16, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: bg, borderWidth: kind === 'line' ? 1.5 : kind === 'plain' || kind === 'redline' ? 1 : 0, borderColor: kind === 'line' ? c.accent : kind === 'redline' ? c.redBg : c.line, opacity: off ? 0.5 : pressed ? 0.82 : 1 }, style]}>
      {busy ? <ActivityIndicator color={fg} /> : Icon && <Icon size={18} color={fg} />}
      <T f="I6" s={s} color={fg} center style={{ flexShrink: 1 }}>{title}</T>{After && !busy && <After size={18} color={fg} />}
    </Pressable>
  )
}
/** A text link with a comfortable touch area. */
export const Link = ({ title, onPress, icon: Icon, after: After, s = 14, line, color, style }: { title: string; onPress: () => void; icon?: LucideIcon; after?: LucideIcon; s?: number; line?: boolean; color?: string; style?: StyleProp<ViewStyle> }) => { const { c } = useApp(), fg = color ?? c.accent; return <Pressable accessibilityRole="link" onPress={onPress} hitSlop={12} style={[{ flexDirection: 'row', alignItems: 'center', gap: 4 }, style]}>{Icon && <Icon size={s + 2} color={fg} />}<T f="I6" s={s} color={fg} style={line && { textDecorationLine: 'underline' }}>{title}</T>{After && <After size={s + 2} color={fg} />}</Pressable> }
export const Dot = ({ icon: Icon, tone, size = 44, bg, fg, r, w }: { icon: LucideIcon; tone?: Tone; size?: number; bg?: string; fg?: string; r?: number; w?: number }) => { const { c } = useApp(); return <View style={{ width: size, height: size, borderRadius: r ?? size / 2, backgroundColor: bg ?? (tone ? c[`${tone}Bg`] : c.soft), alignItems: 'center', justifyContent: 'center' }}><Icon size={w ?? Math.round(size * 0.46)} color={fg ?? (tone ? c[tone] : c.accent)} /></View> }
export function Tag({ text, tone = 'green', icon: Icon, dot, s = 12, line, bg, fg }: { text: string; tone?: Tone; icon?: LucideIcon; dot?: boolean; s?: number; line?: boolean; bg?: string; fg?: string }) {
  const { c } = useApp(), f = fg ?? c[tone]
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', marginVertical: 'auto', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 3, backgroundColor: bg ?? c[`${tone}Bg`], borderWidth: line ? 1 : 0, borderColor: c.mint }}>{Icon ? <Icon size={s + 1} color={f} /> : dot && <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: f }} />}<T f="I7" s={s} color={f} style={{ flexShrink: 1 }}>{text}</T></View>
}
export const Place = ({ text }: { text: string }) => { const { c } = useApp(); return <Tag text={text} icon={MapPin} bg={c.soft} fg={c.accent} /> }
export function Avatar({ name, path, size = 44, ring }: { name: string; path?: string | null; size?: number; ring?: boolean }) {
  const { c } = useApp(), uri = usePhoto(path?.startsWith('demo:') ? null : path), src = path === 'demo:tharuka' ? art.tharuka : path === 'demo:kasun' ? art.kasun : uri ? { uri } : null
  const box = { width: size, height: size, borderRadius: size / 2, borderWidth: ring ? 2 : 0, borderColor: c.brand }
  return src ? <Image source={src} style={box} accessibilityLabel={name} /> : <View style={[box, { backgroundColor: c.soft, alignItems: 'center', justifyContent: 'center' }]}><T f="I7" s={size * 0.36} color={c.accent}>{initials(name)}</T></View>
}
export const initials = (n: string) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase() || '–'
/** A private photo, opened with a link that stops working after an hour. */
export function usePhoto(path?: string | null) {
  const [uri, set] = useState<string | null>(null)
  useEffect(() => { let on = true; set(null); if (path) db.storage.from('report-photos').createSignedUrl(path, 3600).then(({ data }) => { if (on) set(data?.signedUrl ?? null) }); return () => { on = false } }, [path])
  return uri
}

export function Switch({ on, set, label, go }: { on: boolean; set: (v: boolean) => void; label: string; go?: boolean }) {
  const { c } = useApp()
  return <Pressable accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: on }} hitSlop={10} onPress={() => set(!on)} style={{ width: 48, height: 28, borderRadius: 14, padding: 3, backgroundColor: on ? (go ? c.go : c.brand) : go ? c.dash : c.mint, alignItems: on ? 'flex-end' : 'flex-start' }}><View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: '#fff' }} /></Pressable>
}
export function SwitchRow({ on, set, label, sub, icon, first, big, go }: { go?: boolean; on: boolean; set: (v: boolean) => void; label: string; sub?: string; icon?: LucideIcon; first?: boolean; big?: number }) {
  const { c } = useApp()
  return <Row style={{ paddingTop: first ? 0 : 12, borderTopWidth: first ? 0 : 1, borderColor: c.line }}>{icon && <Dot icon={icon} size={big ?? 36} bg={c.greenBg} />}<View style={{ flex: 1 }}><T f="I7">{label}</T>{sub && <T s={12} color={c.muted}>{sub}</T>}</View><Switch on={on} set={set} label={label} go={go} /></Row>
}
export function Field({ label, icon: Icon, hint, error, ok, secret, style, box, ...p }: TextInputProps & { label?: string; icon?: LucideIcon; hint?: string; error?: string; ok?: boolean; secret?: boolean; style?: StyleProp<TextStyle>; box?: StyleProp<ViewStyle> }) {
  const { c } = useApp(), [focus, setFocus] = useState(false), [show, setShow] = useState(false)
  return (
    <View style={{ gap: 6 }}>
      {label && <T f="I6" s={13}>{label}</T>}
      <View style={[{ flexDirection: 'row', alignItems: p.multiline ? 'flex-start' : 'center', gap: 10, minHeight: 52, borderRadius: 12, paddingHorizontal: focus || error ? 13 : 14, backgroundColor: c.card, borderWidth: focus || error ? 2 : 1, borderColor: error ? c.red : focus ? c.accent : c.line }, box]}>
        {Icon && <Icon size={18} color={c.faint} style={p.multiline ? { marginTop: 15 } : undefined} />}
        <TextInput accessibilityLabel={label ?? p.placeholder} placeholderTextColor={c.faint} {...p} secureTextEntry={secret && !show} onFocus={(e) => { setFocus(true); p.onFocus?.(e) }} onBlur={(e) => { setFocus(false); p.onBlur?.(e) }}
          style={[{ flex: 1, minWidth: 0, minHeight: 46, paddingVertical: p.multiline ? 13 : 0, fontSize: 15, fontFamily: FONT.I5, color: c.ink, textAlignVertical: p.multiline ? 'top' : 'center' }, Platform.OS === 'web' && ({ outlineStyle: 'none' } as never), style]} />
        {secret && <Pressable accessibilityRole="button" accessibilityLabel={show ? 'Hide password' : 'Show password'} hitSlop={10} onPress={() => setShow(!show)} style={{ padding: 6 }}>{show ? <EyeOff size={18} color={c.faint} /> : <Eye size={18} color={c.faint} />}</Pressable>}
        {ok && <Ok size={22} />}
      </View>
      {(error || hint) && <T s={12} color={error ? c.red : c.faint} accessibilityRole={error ? 'alert' : undefined}>{error || hint}</T>}
    </View>
  )
}
export const Ok = ({ size = 24, on = true }: { size?: number; on?: boolean }) => { const { c } = useApp(); return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: on ? c.go : c.line, alignItems: 'center', justifyContent: 'center' }}>{on && <Check size={size * 0.6} strokeWidth={3} color="#fff" />}</View> }
/** Rules shown under a new password. */
export const strong = (p: string) => p.length >= 8 && /\d/.test(p) && /[A-Z]/.test(p)
export function Rules({ items }: { items: [string, boolean][] }) {
  const { c } = useApp()
  return <Card pad={14} style={{ gap: 8 }}>{items.map(([text, ok]) => <Row key={text} gap={9}>{ok ? <View style={{ width: 17, height: 17, borderRadius: 9, borderWidth: 1.5, borderColor: c.go, alignItems: 'center', justifyContent: 'center' }}><Check size={10} strokeWidth={3} color={c.go} /></View> : <View style={{ width: 17, height: 17, borderRadius: 9, borderWidth: 1.5, borderColor: c.faint }} />}<T f={ok ? 'I5' : 'I4'} s={13} color={ok ? c.ink : c.faint}>{text}</T></Row>)}</Card>
}
/** Six boxes for the code from the email. */
export function CodeBoxes({ value, set, error }: { value: string; set: (v: string) => void; error?: boolean }) {
  const { c } = useApp(), ref = useRef<ComponentRef<typeof TextInput>>(null)
  return (
    <Pressable onPress={() => ref.current?.focus()} style={{ flexDirection: 'row', justifyContent: 'center', gap: 8 }}>
      {[0, 1, 2, 3, 4, 5].map((i) => { const at = i === Math.min(value.length, 5); return <View key={i} style={{ width: 48, height: 56, borderRadius: 12, backgroundColor: c.card, borderWidth: at || error ? 2 : 1, borderColor: error ? c.red : at ? c.accent : c.line, alignItems: 'center', justifyContent: 'center' }}><T f="M8" s={22}>{value[i] ?? ''}</T></View> })}
      <TextInput ref={ref} accessibilityLabel="Verification code" autoFocus value={value} onChangeText={(v) => set(v.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" textContentType="oneTimeCode" autoComplete="one-time-code" maxLength={6} caretHidden style={[StyleSheet.absoluteFill, { opacity: 0.01 }]} />
    </Pressable>
  )
}
/** On the local demo server no email is sent, so the code is shown on the screen. */
export function DemoCode({ email, kind, use, n }: { email: string; kind: 'signup' | 'recovery'; use: (code: string) => void; n: number }) {
  const { c, x } = useApp(), [code, set] = useState('')
  useEffect(() => { if (isLocal) fetch(`${localUrl}/dev/mail?kind=${kind}&email=${encodeURIComponent(email)}`).then((r) => r.text()).then(set).catch(() => {}) }, [email, kind, n])
  return code ? <Pressable accessibilityRole="button" onPress={() => use(code)} style={{ borderRadius: 12, padding: 12, backgroundColor: c.amberBg }}><T s={13} center color={c.amber}>{x('Demo on this computer: no email is sent. Your code is', 'මේ පරිගණකයේ ආදර්ශය: ඊමේල් යවන්නේ නෑ. කේතය', 'இந்தக் கணினி மாதிரி: மின்னஞ்சல் அனுப்பப்படாது. குறியீடு')} <T f="I7" s={14} color={c.amber}>{code}</T></T></Pressable> : null
}

/** One choice out of a few, as a bar. */
export function Seg<K extends string>({ items, value, set, soft }: { items: { id: K; label: string; n?: number }[]; value: K; set: (v: K) => void; soft?: boolean }) {
  const { c } = useApp()
  return <View style={{ flexDirection: 'row', gap: 4, padding: 4, borderRadius: 12, backgroundColor: soft ? c.soft : c.card, borderWidth: soft ? 0 : 1, borderColor: c.line }}>{items.map(({ id, label, n }) => { const on = id === value; return (
    <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => set(id)} style={{ flex: 1, minHeight: 36, borderRadius: 9, flexDirection: 'row', gap: 4, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? (soft ? c.card : c.brand) : 'transparent' }}>
      <T f={on ? 'I7' : 'I6'} s={12} numberOfLines={1} color={on ? (soft ? c.accent : c.onBrand) : c.muted}>{label}</T>{n !== undefined && <View style={{ borderRadius: 8, paddingHorizontal: 6, backgroundColor: on ? c.card : c.greyBg }}><T f="I7" s={11} color={on ? c.accent : c.grey}>{n}</T></View>}
    </Pressable>) })}</View>
}
/** Small round choices. With scroll they stay on one line. */
export function Pills<K extends string>({ items, value, set, scroll, s = 13, tick = true }: { items: { id: K; label: string; icon?: LucideIcon }[]; value: K | K[] | null; set: (v: K) => void; scroll?: boolean; s?: number; tick?: boolean }) {
  const { c } = useApp()
  const body = items.map(({ id, label, icon: Icon }) => { const on = Array.isArray(value) ? value.includes(id) : value === id, fg = on ? c.onBrand : c.muted, I = on && tick ? Check : Icon; return <Pressable key={id} accessibilityRole="button" accessibilityState={{ selected: on }} hitSlop={6} onPress={() => set(id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 34, borderRadius: 99, paddingHorizontal: 13, backgroundColor: on ? c.brand : c.card, borderWidth: 1, borderColor: on ? c.brand : c.line }}>{I && <I size={14} color={fg} />}<T f="I6" s={s} color={fg}>{label}</T></Pressable> })
  return scroll ? <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20, flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}>{body}</ScrollView> : <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{body}</View>
}
/** A line with a name on the left and a value on the right. */
export function Line({ k, v, first, children, icon: Icon }: { k: string; v?: string; first?: boolean; children?: ReactNode; icon?: LucideIcon }) {
  const { c } = useApp()
  return <Row style={{ minHeight: 38, paddingVertical: 9, borderTopWidth: first ? 0 : 1, borderColor: c.line, justifyContent: 'space-between' }}><T f="I5" s={13} color={c.muted}>{k}</T>{children ?? <Row gap={8} style={{ flexShrink: 1 }}><T f="I6" style={{ textAlign: 'right', flexShrink: 1 }}>{v}</T>{Icon && <Icon size={16} color={c.muted} />}</Row>}</Row>
}
/** A row that opens something. */
export function Go({ icon: Icon, title, sub, onPress, first, color, right }: { icon: LucideIcon; title: string; sub?: string; onPress: () => void; first?: boolean; color?: string; right?: ReactNode }) {
  const { c } = useApp()
  return <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={onPress} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 14, borderTopWidth: first ? 0 : 1, borderColor: c.line, opacity: pressed ? 0.7 : 1 })}><Icon size={20} color={color ?? c.ink} /><View style={{ flex: 1 }}><T f="M7" s={16} color={color}>{title}</T>{sub && <T s={13} color={c.muted} numberOfLines={1}>{sub}</T>}</View>{right ?? <ChevronRight size={17} color={c.muted} />}</Pressable>
}
export const Note = ({ text, icon: Icon = Info, tone, title }: { text: string; icon?: LucideIcon; tone?: Tone; title?: string }) => { const { c } = useApp(); return <View accessibilityRole={tone ? 'alert' : undefined} style={{ flexDirection: 'row', gap: 10, borderRadius: 12, padding: 14, backgroundColor: tone ? c[`${tone}Bg`] : c.soft }}><Icon size={18} color={tone ? c[tone] : c.accent} /><View style={{ flex: 1, gap: 2 }}>{title && <T f="I7" color={tone ? c[tone] : c.accent}>{title}</T>}<T s={13} color={tone && title ? c.muted : tone ? c[tone] : c.ink}>{text}</T></View></View> }
/** Big round picture with a title, for empty and finished pages. */
export function Hero({ icon: Icon, tone, title, text, ring, size = 24 }: { icon: LucideIcon; tone?: Tone; title: string; text?: string; ring?: boolean; size?: number }) {
  const { c } = useApp(), bg = tone ? c[`${tone}Bg`] : c.soft, fg = tone ? c[tone] : c.accent
  return <View style={{ alignItems: 'center', gap: 10, paddingTop: ring ? 8 : 12, paddingBottom: 4 }}>{ring ? <View style={{ width: 112, height: 112, borderRadius: 56, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', marginBottom: 4 }}><View style={{ width: 76, height: 76, borderRadius: 38, backgroundColor: c.card, alignItems: 'center', justifyContent: 'center' }}><Icon size={36} color={fg} /></View></View> : <Dot icon={Icon} size={88} w={40} bg={bg} fg={fg} />}<T f="M8" s={size} center accessibilityRole="header">{title}</T>{text && <T s={ring ? 15 : 14} h={22} center color={c.muted}>{text}</T>}</View>
}
export function Empty({ icon, title, text, children, tone }: { icon: LucideIcon; title: string; text?: string; children?: ReactNode; tone?: Tone }) { return <View style={{ gap: 14, paddingVertical: 48 }}><Hero ring icon={icon} title={title} text={text} tone={tone} size={22} />{children}</View> }

export interface Tab { id: string; href: string; label: string; icon: LucideIcon; dot?: boolean }
let tabs: { items: () => Tab[]; go: (href: string) => void; pill?: boolean } = { items: () => [], go: () => {} }
/** Each app says once which tabs it has. */
export const useTabs = (t: typeof tabs) => { tabs = t }
function TabBar({ at }: { at: string }) {
  const { c } = useApp(), safe = useSafeAreaInsets()
  return <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: 4, paddingHorizontal: tabs.pill ? 7 : 8, paddingTop: 6, paddingBottom: Math.max(safe.bottom, 8), backgroundColor: c.card, borderTopWidth: 1, borderColor: c.line }}>{tabs.items().map(({ id, href, label, icon: Icon, dot }) => { const on = id === at, fg = tabs.pill ? (on ? c.accent : c.ink) : on ? c.accent : c.muted; return (
    <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={label} onPress={() => tabs.go(href)} style={{ flex: 1, minHeight: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center', gap: 5, backgroundColor: on && tabs.pill ? c.soft : 'transparent' }}><View><Icon size={21} color={tabs.pill ? c.accent : fg} />{dot && <View style={{ position: 'absolute', top: -2, right: -3, width: 7, height: 7, borderRadius: 4, backgroundColor: c.accent }} />}</View><T f="I6" s={12} h={15} numberOfLines={1} color={fg}>{label}</T></Pressable>) })}</View>
}

/** White bar at the top. arrow: with a tail, or a small chevron as some Figma pages use. */
export function Head({ title, sub, chip, back, right, center, size = 20, chevron, box }: { title: string; sub?: string; chip?: ReactNode; back?: () => void; right?: ReactNode; center?: boolean; size?: number; chevron?: boolean; box?: boolean }) {
  const { c, t } = useApp(), Icon = chevron ? ChevronLeft : ArrowLeft
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: box ? 12 : 8, paddingTop: box ? 6 : 10, paddingBottom: box ? 12 : 14, paddingLeft: back ? (box ? 16 : 14) : 20, paddingRight: 20, backgroundColor: c.card, borderBottomWidth: 1, borderColor: c.line, minHeight: 62 }}>
      {back && <Pressable accessibilityRole="button" accessibilityLabel={t('back')} hitSlop={8} onPress={back} style={{ width: box ? 44 : 36, height: box ? 44 : 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: box ? 1 : 0, borderColor: c.line }}><Icon size={20} color={c.ink} /></Pressable>}
      <View style={{ flex: 1, gap: chip ? 3 : 1, alignItems: center ? 'center' : 'flex-start' }}><T f="M8" s={size} accessibilityRole="header">{title}</T>{chip}{sub && <T f={box ? 'I5' : 'I4'} s={box ? 12 : 13} color={c.muted}>{sub}</T>}</View>
      {right ?? (center && back ? <View style={{ width: 36 }} /> : null)}
    </View>
  )
}
/** Page frame: header, scrolling body, a dock for the main action and the tab bar. */
export function Screen({ head, children, dock, strip, flat, tab, gap = 12, pad = 20, bg, under, refresh }: { head?: ReactNode; children: ReactNode; dock?: ReactNode; strip?: ReactNode; flat?: boolean; tab?: string; gap?: number; pad?: number; bg?: string; under?: boolean; refresh?: string }) {
  const { c } = useApp(), safe = useSafeAreaInsets(), ref = useRef<ComponentRef<typeof ScrollView>>(null)
  useEffect(() => { ref.current?.scrollTo({ y: 0, animated: false }) }, [refresh])
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: bg ?? c.bg }}>
      {!under && <View style={{ height: safe.top, backgroundColor: head ? c.card : bg ?? c.bg }} />}
      {head}{strip}
      {flat ? <View style={{ flex: 1 }}>{children}</View> : <ScrollView ref={ref} style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, padding: pad, paddingTop: 16, gap }}>{children}</ScrollView>}
      {dock && <View style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: tab ? 12 : Math.max(safe.bottom, 16), gap: 10 }}>{dock}</View>}
      {tab && <TabBar at={tab} />}
    </KeyboardAvoidingView>
  )
}
export const Loading = () => { const { c } = useApp(); return <View style={{ flex: 1, minHeight: 200, alignItems: 'center', justifyContent: 'center', backgroundColor: c.bg }}><ActivityIndicator size="large" color={c.go} accessibilityLabel="Loading" /></View> }
export const Logo = ({ w = 82 }: { w?: number }) => { const { isDark } = useApp(); return <Image source={isDark ? art.logoDark : art.logo} style={{ width: w, height: w * 0.69 }} resizeMode="contain" accessibilityLabel="CleenFleet" /> }
export const Brand = ({ w = 82, s = 20 }: { w?: number; s?: number }) => { const { c } = useApp(); return <View style={{ alignItems: 'center', gap: 4 }}><Logo w={w} /><T f="M8" s={s} color={c.accent}>CleenFleet</T></View> }
/** First page while the app gets ready. */
export function Splash({ tag, tagIcon }: { tag?: string; tagIcon?: LucideIcon }) {
  const { c, x, isDark } = useApp()
  return <View style={{ flex: 1, backgroundColor: isDark ? c.bg : '#e6f4ea' }}><View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, minHeight: 300 }}><Brand w={160} s={30} />{tag && <Tag text={tag} icon={tagIcon} bg={c.soft} fg={c.accent} />}<T f="I5" s={16} h={24} center color={c.muted}>{x('Track the Truck.\nKeep Sri Lanka Clean.', 'ට්‍රක් එක බලන්න.\nලංකාව පිරිසිදුව තබමු.', 'வண்டியைக் கண்காணி.\nஇலங்கையைத் தூய்மையாக வை.')}</T></View><Image source={art.splash} style={{ width: '100%', height: '55%' }} resizeMode="cover" /><View style={{ position: 'absolute', bottom: 42, alignSelf: 'center', flexDirection: 'row', gap: 8, borderRadius: 99, paddingHorizontal: 16, paddingVertical: 8, backgroundColor: '#ffffffea' }}><ActivityIndicator size="small" color="#14532d" /><T f="I6" s={13} color="#14532d">{x('Loading…', 'සූදානම් වෙනවා…', 'ஏற்றுகிறது…')}</T></View></View>
}
export function Sheet({ open, close, children, title, sub, icon, tone }: { open: boolean; close: () => void; title?: string; sub?: string; icon?: LucideIcon; tone?: Tone; children: ReactNode }) {
  const { c } = useApp(), safe = useSafeAreaInsets()
  return <Modal visible={open} transparent animationType="slide" onRequestClose={close}><Pressable accessibilityLabel="Close" onPress={close} style={[StyleSheet.absoluteFill, { backgroundColor: '#0f172a80' }]} /><View style={{ marginTop: 'auto', width: '100%', maxWidth: 440, maxHeight: '86%', alignSelf: 'center', backgroundColor: c.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingTop: 12, paddingBottom: safe.bottom + 16, gap: 14 }}><View style={{ width: 40, height: 5, borderRadius: 3, backgroundColor: c.dash, alignSelf: 'center' }} />{title && <Row>{icon && <Dot icon={icon} tone={tone} />}<View style={{ flex: 1 }}><T f="M8" s={20}>{title}</T>{sub && <T s={13} color={c.muted}>{sub}</T>}</View></Row>}{children}</View></Modal>
}
/** A field that opens a list to choose from. */
export function Pick<K extends string>({ label, icon: Icon, items, value, set, find, find2 }: { label: string; icon: LucideIcon; items: { id: K; label: string; sub?: string }[]; value: K | null; set: (v: K) => void; find?: string; find2?: boolean }) {
  const { c } = useApp(), [open, setOpen] = useState(false), [q, setQ] = useState(''), now = items.find((i) => i.id === value), shown = q ? items.filter((i) => `${i.label} ${i.sub ?? ''}`.toLowerCase().includes(q.toLowerCase())) : items
  return <>
    <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${now?.label ?? ''}`} disabled={!items.length} onPress={() => setOpen(true)} style={{ opacity: items.length ? 1 : 0.5, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, borderRadius: 12, borderWidth: 1, borderColor: c.line, paddingHorizontal: 14, paddingVertical: 9, backgroundColor: c.bg }}><Icon size={20} color={c.accent} /><View style={{ flex: 1 }}><T f="I6" s={12} color={c.muted}>{label}</T><T f="M7" color={now ? c.ink : c.faint}>{now?.label ?? '–'}</T></View><ChevronDown size={17} color={c.muted} /></Pressable>
    <Sheet open={open} close={() => setOpen(false)} title={label}>
      {find && <Field icon={Search} placeholder={find} value={q} onChangeText={setQ} />}
      <ScrollView style={{ flexGrow: 0 }} keyboardShouldPersistTaps="handled">{shown.map((i, n) => <Pressable key={i.id} accessibilityRole="button" accessibilityState={{ selected: i.id === value }} onPress={() => { set(i.id); setOpen(false); setQ('') }} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingVertical: 8, borderTopWidth: n ? 1 : 0, borderColor: c.line }}><View style={{ flex: 1 }}><T f={i.id === value ? 'I7' : 'I5'} s={15} color={i.id === value ? c.accent : c.ink}>{i.label}</T>{i.sub && <T s={12} color={c.muted}>{i.sub}</T>}</View>{i.id === value && <Check size={19} color={c.accent} />}</Pressable>)}</ScrollView>
    </Sheet>
  </>
}
export const LangSeg = () => { const { lang, setLang } = useApp(); return <Seg items={LANGS.map(([id, label]) => ({ id, label }))} value={lang} set={setLang} /> }

type Msg = { text: string; sub?: string; bad?: boolean; action?: { label: string; run: () => void } }
let show: (m: Msg | null) => void = () => {}
export const toast = (text: string, action?: Msg['action'], sub?: string, bad?: boolean) => show({ text, action, sub, bad })
export function Toasts() {
  const [m, set] = useState<Msg | null>(null), safe = useSafeAreaInsets()
  useEffect(() => { show = set; return () => { show = () => {} } }, [])
  useEffect(() => { if (!m) return; const k = setTimeout(() => set(null), m.action ? 6000 : 3500); return () => clearTimeout(k) }, [m])
  if (!m) return null
  return <View pointerEvents="box-none" style={{ position: 'absolute', left: 16, right: 16, top: safe.top + 12 }}><View accessibilityRole="alert" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 54, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: '#0f172a' }}><View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: m.bad ? '#dc2626' : '#16a34a', alignItems: 'center', justifyContent: 'center' }}>{m.bad ? <X size={15} strokeWidth={3} color="#fff" /> : <Check size={15} strokeWidth={3} color="#fff" />}</View><View style={{ flex: 1 }}><T f="I7" color="#fff">{m.text}</T>{m.sub && <T s={12} color="#cbd5e1">{m.sub}</T>}</View>{m.action && <Pressable accessibilityRole="button" onPress={() => { m.action!.run(); set(null) }} style={{ minHeight: 40, justifyContent: 'center', paddingHorizontal: 8 }}><T f="I7" color="#86efac">{m.action.label}</T></Pressable>}</View></View>
}
/** Runs an action with a busy flag and shows any problem as a message. */
export function useAct(): [string | null, <V>(key: string, fn: () => Promise<V>) => Promise<V | undefined>] {
  const [busy, set] = useState<string | null>(null), { t } = useApp()
  return [busy, async (key, fn) => { set(key); try { return await fn() } catch (e) { toast(/network|fetch/i.test((e as Error).message) ? t('needSignal') : (e as Error).message, undefined, undefined, true) } finally { set(null) } }]
}
/** On a wide browser window the phone apps stay phone-sized. */
export const Phone = ({ children }: { children: ReactNode }) => Platform.OS === 'web' ? <View style={{ flex: 1, backgroundColor: '#dfe9e3' }}><View style={{ flex: 1, width: '100%', maxWidth: 440, alignSelf: 'center', overflow: 'hidden' }}>{children}</View></View> : <>{children}</>
export { ArrowRight }

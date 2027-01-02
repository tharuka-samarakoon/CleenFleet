import type { PickupStatus } from '@cleenfleet/types'
import { Card, Dot, Link, Row, Screen, T, useApp } from '@cleenfleet/ui'
import { Redirect, router, useLocalSearchParams } from 'expo-router'
import { Ban, Camera, CircleCheck, MapPin, Radio, RotateCcw, X, type LucideIcon } from 'lucide-react-native'
import { Pressable, View } from 'react-native'
import { useDriver } from '../../lib/data'
import { Bar, Chip, look, Strips } from '../../lib/parts'

/** One tap for what happened. Nothing to type. */
export default function MarkStop() {
  const { id } = useLocalSearchParams<{ id: string }>(), { x, c, isDark } = useApp(), d = useDriver(), s = d.stops.find((i) => i.id === id)
  if (!d.active || !s) return <Redirect href="/stops" />
  const press = (k: PickupStatus) => () => { d.mark(s.id, k); router.replace({ pathname: '/done', params: { id: s.id } }) }
  const row = (Icon: LucideIcon, a: string, b: string, bg: string, box: string, fg: string, go: () => void, on = false) => <Pressable key={a} accessibilityRole="button" accessibilityLabel={a} accessibilityState={{ selected: on }} onPress={go} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 72, borderRadius: 14, borderWidth: on ? 2 : 1, borderColor: on ? fg : c.line, backgroundColor: on ? bg : c.card, paddingVertical: 10, paddingHorizontal: 15, opacity: pressed ? 0.75 : 1 })}><Dot icon={Icon} size={46} r={12} w={28} bg={box} fg={fg} /><View style={{ flex: 1 }}><T f="M7" s={17}>{a}</T><T s={13} color={c.muted}>{b}</T></View></Pressable>
  return (
    <Screen tab="stops" head={<Bar to="/stops" title={x('Mark this stop', 'නැවතුම සලකුණු කරන්න', 'நிறுத்தத்தைக் குறி')} sub={`${d.w!.route!.code} · ${x(`Stop ${s.seq} of ${d.stops.length}`, `නැවතුම ${s.seq}/${d.stops.length}`, `நிறுத்தம் ${s.seq}/${d.stops.length}`)}`} chip={<Chip icon={Radio} text={x('Live', 'සජීවී', 'நேரலை')} />} />} strip={<Strips />}>
      <Card pad={14}><Row><Dot icon={MapPin} /><View style={{ flex: 1 }}><T f="M7" s={16}>{x('Stop', 'නැවතුම', 'நிறுத்தம்')} #{s.seq} · {s.name}</T><T s={12} color={c.muted}>{d.w!.route!.area}</T></View>{s.status ? <Chip tone={look[s.status].tone} text={x(...look[s.status].name)} /> : <Chip bg={c.soft} fg={c.accent} text={s.id === d.next?.id ? x('Now', 'දැන්', 'இப்போது') : x('Pending', 'ඉතිරියි', 'நிலுவை')} />}</Row></Card>
      <T f="I6" s={15}>{x(`What happened at ${s.name}?`, `${s.name} එකේ මොකද වුණේ?`, `${s.name} இல் என்ன நடந்தது?`)}</T>
      {row(CircleCheck, x('Pickup done', 'කසළ ගත්තා', 'சேகரித்தாயிற்று'), x('The crew collected the waste', 'කණ්ඩායම කසළ ගත්තා', 'குழு கழிவைச் சேகரித்தது'), isDark ? c.greenBg : '#daf2e3', isDark ? c.soft : '#b9e6c9', c.accent, press('collected'), s.status === 'collected')}
      {row(Ban, x('No bins out', 'බඳුන් නෑ', 'தொட்டி இல்லை'), x('Skip this stop', 'මේක මඟහරින්න', 'இந்த நிறுத்தத்தைத் தவிர்'), isDark ? c.amberBg : '#fff0cc', isDark ? c.card : '#ffe09a', isDark ? c.amber : '#7c4a03', press('skipped'), s.status === 'skipped')}
      {row(X, x('Access blocked', 'යන්න බෑ', 'வழி தடை'), x("The truck couldn't reach this stop", 'ට්‍රක් එකට යන්න බැරි වුණා', 'வண்டி செல்ல முடியவில்லை'), isDark ? c.redBg : '#fce7e3', isDark ? c.card : '#f9c9c0', isDark ? c.red : '#a61b1b', press('blocked'), s.status === 'blocked')}
      {row(Camera, x('Add photo or note', 'ඡායාරූපයක් හෝ සටහනක්', 'படம் அல்லது குறிப்பு'), s.photo || s.note ? x('Added · tap to change', 'දාලා තියෙනවා · වෙනස් කරන්න ඔබන්න', 'சேர்க்கப்பட்டது · மாற்றத் தட்டவும்') : x('Optional evidence for the council', 'කැමති නම් විතරයි', 'விரும்பினால் மட்டும்'), c.quiet, c.soft, c.muted, () => router.push({ pathname: '/note', params: { id: s.id } }))}
      {s.status && <Link style={{ alignSelf: 'center', paddingVertical: 8 }} icon={RotateCcw} title={x('Undo this stop', 'සලකුණ අයින් කරන්න', 'குறியை நீக்கு')} onPress={() => d.mark(s.id, null)} />}
    </Screen>
  )
}

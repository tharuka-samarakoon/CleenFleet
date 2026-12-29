import { Card, Dot, Hero, Row, Screen, T, useApp } from '@cleenfleet/ui'
import { Redirect, router } from 'expo-router'
import { CircleCheck, LayoutDashboard, Scale, ShieldCheck, Star, Timer, type LucideIcon } from 'lucide-react-native'
import { useDriver } from '../lib/data'
import { B, LogoBar, span } from '../lib/parts'

export default function Finished() {
  const { x, c } = useApp(), d = useDriver(), t = d.trip
  if (!t || t.status !== 'completed') return <Redirect href="/" />
  const box = (I: LucideIcon, v: string, k: string) => <Card style={{ flex: 1, gap: 6 }}><Dot icon={I} size={34} /><T f="M8" s={22}>{v}</T><T s={12} color={c.muted}>{k}</T></Card>
  return (
    <Screen tab="home" head={<LogoBar />} dock={<B icon={LayoutDashboard} title={x('Back to dashboard', 'මුල් පිටුවට', 'முகப்புக்கு')} onPress={() => router.dismissTo('/')} />}>
      <Hero tone="green" icon={CircleCheck} title={x('Shift completed', 'අද වැඩ ඉවරයි', 'பணி முடிந்தது')} text={x(`Great work, ${d.w!.me.full_name.split(' ')[0]}. Route ${d.w!.route?.code} is closed and residents have been updated.`, `නියමයි, ${d.w!.me.full_name.split(' ')[0]}. ${d.w!.route?.code} ඉවරයි.`, `அருமை, ${d.w!.me.full_name.split(' ')[0]}. ${d.w!.route?.code} முடிந்தது.`)} />
      <Row style={{ alignItems: 'stretch' }}>{box(Scale, t.weight_t == null ? '–' : `${Number(t.weight_t)} t`, x('Waste collected', 'එකතු කළ කසළ', 'சேகரித்த கழிவு'))}{box(Timer, span(new Date(t.ended_at!).getTime() - new Date(t.started_at).getTime()), x('Time on duty', 'වැඩ කළ කාලය', 'பணி நேரம்'))}</Row>
      <Row style={{ alignItems: 'stretch' }}>{box(ShieldCheck, String(t.incidents), x('Incidents', 'ගැටලු', 'சம்பவங்கள்'))}{box(Star, d.w!.stats.rating == null ? '–' : String(d.w!.stats.rating), x('Resident rating', 'පදිංචිකරුවන්ගේ අගය', 'மக்கள் மதிப்பீடு'))}</Row>
    </Screen>
  )
}

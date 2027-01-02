import { Rating } from '../lib/Rating'
import { Card, Dot, Hero, Row, Screen, T, useApp } from '@cleenfleet/ui'
import { Redirect, router } from 'expo-router'
import { CircleCheck, LayoutDashboard, Scale, ShieldCheck, Timer, TriangleAlert, type LucideIcon } from 'lucide-react-native'
import { useDriver } from '../lib/data'
import { B, LogoBar, span } from '../lib/parts'

export default function Finished() {
  const { x, c } = useApp(), d = useDriver(), t = d.trip
  if (!t || t.status !== 'completed') return <Redirect href="/" />
  const total = d.stops.length, done = total - d.left, early = d.left > 0
  const box = (I: LucideIcon, v: string, k: string) => <Card style={{ flex: 1, gap: 6 }}><Dot icon={I} size={34} /><T f="M8" s={22}>{v}</T><T s={12} color={c.muted}>{k}</T></Card>
  return (
    <Screen tab="home" head={<LogoBar />} dock={<B icon={LayoutDashboard} title={x('Back to dashboard', 'මුල් පිටුවට', 'முகப்புக்கு')} onPress={() => router.dismissTo('/')} />}>
      <Hero tone={early ? 'amber' : 'green'} icon={early ? TriangleAlert : CircleCheck}
        title={early ? x('Shift ended early', 'වැඩ කලින් අවසන් කළා', 'பணி முன்னதாக முடிந்தது') : x('Shift completed', 'අද වැඩ ඉවරයි', 'பணி முடிந்தது')}
        text={early
          ? x(`${done} of ${total} stops were marked (${d.left} unmarked). Route ${d.w!.route?.code} is closed and reported to the council.`, `නැවතුම් ${total}න් ${done}ක් සලකුණු කළා (${d.left}ක් ඉතිරියි). ${d.w!.route?.code} වසා සභාවට දැනුම් දුන්නා.`, `${total} இல் ${done} நிறுத்தங்கள் குறிக்கப்பட்டன (${d.left} மீதம்). ${d.w!.route?.code} மூடப்பட்டது.`)
          : x(`Great work, ${d.w!.me.full_name.split(' ')[0]}. Route ${d.w!.route?.code} is closed and residents have been updated.`, `නියමයි, ${d.w!.me.full_name.split(' ')[0]}. ${d.w!.route?.code} ඉවරයි.`, `அருமை, ${d.w!.me.full_name.split(' ')[0]}. ${d.w!.route?.code} முடிந்தது.`)} />
      <Row style={{ alignItems: 'stretch' }}>{box(Scale, t.weight_t == null ? '–' : `${Number(t.weight_t)} t`, x('Waste collected', 'එකතු කළ කසළ', 'சேகரித்த கழிவு'))}{box(Timer, span(new Date(t.ended_at!).getTime() - new Date(t.started_at).getTime()), x('Time on duty', 'වැඩ කළ කාලය', 'பணி நேரம்'))}</Row>
      <Row style={{ alignItems: 'stretch' }}>{box(ShieldCheck, early ? `${done} / ${total}` : String(t.incidents), early ? x('Stops marked', 'සලකුණු නැවතුම්', 'குறித்த நிறுத்தங்கள்') : x('Incidents', 'ගැටලු', 'சம்பவங்கள்'))}<Rating /></Row>
    </Screen>
  )
}

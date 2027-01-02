import { must } from '@cleenfleet/shared'
import type { Incident } from '@cleenfleet/types'
import { Card, db, Label, Row, Screen, T, useAct, useApp } from '@cleenfleet/ui'
import { router, useLocalSearchParams } from 'expo-router'
import { Radio, Route, TriangleAlert, Truck, X, type LucideIcon } from 'lucide-react-native'
import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { useDriver } from '../lib/data'
import { B, Bar, Chip, OffDuty } from '../lib/parts'

const TIMES: [number, string][] = [[15, '+15m'], [30, '+30m'], [60, '+1h'], [120, '+2h']]
export default function Delay() {
  const p = useLocalSearchParams<{ kind?: Incident }>(), { x, c } = useApp(), d = useDriver(), [kind, setKind] = useState<Incident>(p.kind ?? 'traffic'), [min, setMin] = useState(30), [busy, act] = useAct()
  if (!d.active) return <OffDuty tab="report" title={x('Report a delay', 'ප්‍රමාදයක් දන්වන්න', 'தாமதத்தை அறிவி')} text={x('Start duty first.', 'මුලින් රාජකාරිය අරඹන්න.', 'முதலில் பணியைத் தொடங்கவும்.')} />
  const tiles: [Incident, LucideIcon, string, string, string][] = [['traffic', Route, x('Traffic', 'තදබදය', 'நெரிசல்'), c.amber, c.amberBg], ['breakdown', Truck, x('Breakdown', 'ට්‍රක් දෝෂයක්', 'பழுது'), c.red, c.redBg], ['roadblock', X, x('Road blocked', 'පාර අවහිරයි', 'பாதை தடை'), c.red, c.redBg], ['weather', TriangleAlert, x('Bad weather', 'අයහපත් කාලගුණය', 'மோசமான வானிலை'), c.blue, c.blueBg]]
  const tile = ([k, I, a, fg, bg]: (typeof tiles)[number]) => <Pressable key={k} accessibilityRole="radio" accessibilityLabel={a} accessibilityState={{ checked: kind === k }} onPress={() => setKind(k)} style={{ flex: 1, minHeight: 78, padding: 8, borderRadius: 12, borderWidth: kind === k ? 2.5 : 1, borderColor: kind === k ? fg : c.line, backgroundColor: kind === k ? bg : c.card, alignItems: 'center', justifyContent: 'center', gap: 6 }}><I size={24} color={fg} /><T f="I7" center color={kind === k ? fg : c.ink}>{a}</T></Pressable>
  const send = () => act('go', async () => { const told = await must<number>(db.rpc('report_incident', { p_kind: kind, p_minutes: min })); await d.reload(); router.replace({ pathname: '/delayed', params: { kind, min, told } }) })
  return (
    <Screen tab="report" head={<Bar to="/report" title={x('Report a delay', 'ප්‍රමාදයක් දන්වන්න', 'தாமதத்தை அறிவி')} sub={d.next ? `${x('Stop', 'නැවතුම', 'நிறுத்தம்')} #${d.next.seq} · ${d.next.name}` : d.w!.route!.code} chip={<Chip icon={Radio} text={x('Live', 'සජීවී', 'நேரலை')} />} />} dock={<B icon={Radio} title={x('Send delay update', 'දැනුම් දෙන්න', 'தாமதத்தை அனுப்பு')} busy={busy === 'go'} onPress={send} />}>
      <View><T f="M7" s={22}>{x('Choose a reason', 'හේතුව තෝරන්න', 'காரணத்தைத் தேர்வு')}</T><T s={13} color={c.muted}>{x('Add the estimated delay before sending.', 'කොච්චර වෙලා යයිද කියලා දාන්න.', 'எவ்வளவு தாமதம் எனச் சேர்க்கவும்.')}</T></View>
      <Label>{x('Issue type', 'ගැටලුව', 'பிரச்சினை')}</Label>
      <Row>{tiles.slice(0, 2).map(tile)}</Row><Row>{tiles.slice(2).map(tile)}</Row>
      <Card style={{ gap: 12 }}><Row style={{ justifyContent: 'space-between' }}><Label color={c.accent}>{x('Estimated delay', 'ප්‍රමාදය', 'மதிப்பிட்ட தாமதம்')}</Label><T f="I7" s={15}>{min < 60 ? `+${min} min` : `+${min / 60} h`}</T></Row><View style={{ height: 7, borderRadius: 4, backgroundColor: c.dash, overflow: 'hidden' }}><View style={{ width: `${(min / 120) * 100}%`, height: 7, backgroundColor: c.go }} /></View><Row gap={8}>{TIMES.map(([m, l]) => <Pressable key={m} accessibilityRole="radio" accessibilityState={{ checked: min === m }} accessibilityLabel={l} onPress={() => setMin(m)} style={{ flex: 1, height: 44, borderRadius: 11, borderWidth: 1, borderColor: min === m ? c.brand : c.line, backgroundColor: min === m ? c.brand : c.card, alignItems: 'center', justifyContent: 'center' }}><T f="I7" s={13} color={min === m ? c.onBrand : c.ink}>{l}</T></Pressable>)}</Row></Card>
    </Screen>
  )
}

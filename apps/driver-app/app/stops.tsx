import { clock, dayMonth } from '@cleenfleet/shared'
import { Card, Label, Screen, T, useApp } from '@cleenfleet/ui'
import { router } from 'expo-router'
import { Flag, MapPin, SquarePen } from 'lucide-react-native'
import { View } from 'react-native'
import { useDriver } from '../lib/data'
import { OfflineStops } from '../lib/Offline'
import { B, Bar, Chip, OffDuty, StopRows, Strips, Tap } from '../lib/parts'

export default function Stops() {
  const { x, c, t, lang } = useApp(), d = useDriver(), { route, extra } = d.w!, total = d.stops.length, n = (k: string) => d.stops.filter((s) => s.status === k).length
  if (!d.active) return <OffDuty tab="stops" title={x('Collection stops', 'නැවතුම්', 'சேகரிப்பு நிறுத்தங்கள்')} text={x('You can check the route before duty. Start duty to record collected, skipped or blocked stops.', 'කලින් බලන්න පුළුවන්. සලකුණු කරන්න රාජකාරිය අරඹන්න.', 'முன்பே பார்க்கலாம். பதிய பணியைத் தொடங்கவும்.')} doneTitle={x("Today's stops", 'අද නැවතුම්', 'இன்றைய நிறுத்தங்கள்')} doneText={x("Today's shift has ended. Here are the recorded stop outcomes.", 'අද වැඩ අවසන්. සටහන් කළ නැවතුම් පහතින් බලන්න.', 'இன்றைய பணி முடிந்தது. பதிவான நிறுத்தங்கள் கீழே.')}>{d.finished ? <StopRows list={d.stops} /> : d.stops.map((s) => <T key={s.id} f="I6">{s.seq}. {s.name}</T>)}</OffDuty>
  if (d.offline) return <OfflineStops />
  const cell = (v: number, k: string, color: string) => <View key={k} style={{ flex: 1, alignItems: 'center' }}><T f="M8" s={20} color={color}>{v}</T><T s={12} color={c.muted} numberOfLines={1}>{k}</T></View>
  return (
    <Screen tab="stops" head={<Bar title={x('Collection checklist', 'නැවතුම් ලැයිස්තුව', 'சேகரிப்புப் பட்டியல்')} sub={`${route!.code} · ${route!.ward}`} chip={<Chip text={`${total - d.left} / ${total}`} />} />} strip={<Strips />}
      dock={d.next ? <B icon={SquarePen} title={x('Update current stop', 'මේ නැවතුම සලකුණු කරන්න', 'தற்போதைய நிறுத்தம்')} onPress={() => router.push({ pathname: '/stop/[id]', params: { id: d.next!.id } })} /> : <B icon={Flag} title={x('Finish on Home', 'මුල් පිටුවෙන් අවසන් කරන්න', 'முகப்பில் முடி')} onPress={() => router.dismissTo('/')} />}>
      <Card style={{ gap: 12 }}><View style={{ flexDirection: 'row' }}>{cell(n('collected'), x('Collected', 'ගත්තා', 'சேகரித்தது'), c.green)}{cell(n('skipped'), x('Skipped', 'මඟහැරියා', 'தவிர்த்தது'), c.amber)}{cell(n('blocked'), x('Blocked', 'අවහිර', 'தடை'), c.red)}{cell(d.left, x('Pending', 'ඉතිරි', 'நிலுவை'), c.ink)}</View><View style={{ height: 7, borderRadius: 4, backgroundColor: c.dash, overflow: 'hidden' }}><View style={{ width: `${((total - d.left) / Math.max(1, total)) * 100}%`, height: 7, backgroundColor: c.go }} /></View></Card>
      {extra.length > 0 && <><Label>{x('Follow-up pickups', 'අමතර එකතු කිරීම්', 'கூடுதல் சேகரிப்புகள்')}</Label>{extra.map((e) => <Tap key={e.id} icon={MapPin} tone="amber" title={e.address} sub={`${e.slot_start ? `${dayMonth(lang, e.slot_start)} · ${clock(e.slot_start)} · ` : ''}${e.code} · ${e.other || t(e.type)}`} onPress={() => router.push({ pathname: '/extra/[id]', params: { id: e.id } })} />)}</>}
      <Label>{x('Stops', 'නැවතුම්', 'நிறுத்தங்கள்')}</Label>
      <StopRows list={d.stops} now={d.next?.id} onPress={(s) => router.push({ pathname: '/stop/[id]', params: { id: s.id } })} />
    </Screen>
  )
}

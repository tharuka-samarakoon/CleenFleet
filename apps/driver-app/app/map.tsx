import { Dot, Map, Row, Screen, T, useApp } from '@cleenfleet/ui'
import { router } from 'expo-router'
import { CircleCheck, Flag, List, MapPin, Navigation, Radio } from 'lucide-react-native'
import { View } from 'react-native'
import { useDriver } from '../lib/data'
import { Book, Lost } from '../lib/Offline'
import { B, Bar, Chip, navigateTo, OffDuty, Strips } from '../lib/parts'

export default function MapPage() {
  const { x, c } = useApp(), d = useDriver(), n = d.next, r = d.w!.route, total = d.stops.length
  if (!d.active) return <OffDuty tab="map" title={x('Route preview', 'මාර්ගය', 'பாதை முன்னோட்டம்')} text={x("Check today's route. Live tracking starts when you go on duty.", 'අද මාර්ගය බලන්න. සජීවී පෙන්වීම පටන් ගන්නේ රාජකාරියට ගියාම.', 'இன்றைய பாதையைப் பாருங்கள். பணியில் சேர்ந்ததும் நேரலை தொடங்கும்.')} doneTitle={d.left > 0 ? x('Shift ended early', 'වැඩ කලින් අවසන් කළා', 'பணி முன்னதாக முடிந்தது') : x('Shift completed', 'අද වැඩ ඉවරයි', 'பணி முடிந்தது')} doneText={x("Today's route has ended and live GPS tracking is off.", 'අද ගමන අවසන්. සජීවී GPS පෙන්වීම නතර කර ඇත.', 'இன்றைய பாதை முடிந்து நேரலை GPS நிறுத்தப்பட்டது.')}><View style={{ height: 150, borderRadius: 12, overflow: 'hidden' }}><Map style={{ flex: 1 }} stops={d.stops} /></View></OffDuty>
  if (d.offline) return <Book />
  if (d.gps.state === 'lost' || d.gps.state === 'denied') return <Lost />
  const at = n ? x(`Stop ${n.seq} of ${total}`, `නැවතුම ${n.seq}/${total}`, `நிறுத்தம் ${n.seq}/${total}`) : x('All stops marked', 'ඔක්කොම ඉවරයි', 'அனைத்தும் முடிந்தது')
  return (
    <Screen flat tab="map" head={<Bar title={x('Route map', 'මාර්ග සිතියම', 'பாதை வரைபடம்')} sub={`${x('Route', 'මාර්ගය', 'பாதை')} ${r?.code} · ${at}`} chip={<Chip icon={Radio} tone={d.gps.demo ? 'amber' : 'green'} text={d.gps.demo ? x('Demo GPS', 'ආදර්ශ GPS', 'மாதிரி GPS') : x('Live', 'සජීවී', 'நேரலை')} />} />} strip={<Strips />}>
      <Map style={{ flex: 1 }} stops={d.stops} truck={d.gps.at} truckLabel={d.w!.truck?.code} />
      <View style={{ marginTop: -18, borderTopLeftRadius: 20, borderTopRightRadius: 20, borderWidth: 1, borderColor: c.line, backgroundColor: c.card, padding: 20, paddingTop: 16, gap: 12 }}>
        <Row><Dot icon={n ? MapPin : CircleCheck} size={40} /><View style={{ flex: 1 }}><T f="M7" s={16}>{n ? `${x('Next stop', 'ඊළඟ', 'அடுத்து')} · ${n.name}` : x('Every stop is marked', 'ඔක්කොම නැවතුම් ඉවරයි', 'அனைத்தும் முடிந்தது')}</T><T s={12} color={c.muted}>{r?.area} · {at}</T></View>{n && <Chip tone="blue" text={`${x('STOP', 'නැවතුම', 'நிறுத்தம்')} ${n.seq}`} />}</Row>
        {n ? <B icon={CircleCheck} title={x('Arrived at stop', 'නැවතුමට ආවා', 'நிறுத்தத்தை அடைந்தேன்')} onPress={() => router.push({ pathname: '/stop/[id]', params: { id: n.id } })} /> : <B icon={Flag} title={x('Finish on Home', 'මුල් පිටුවෙන් අවසන් කරන්න', 'முகப்பில் முடி')} onPress={() => router.dismissTo('/')} />}
        <Row><B kind="plain" h={48} s={14} icon={List} style={{ flex: 1, paddingHorizontal: 6 }} title={x('View stop list', 'නැවතුම් ලැයිස්තුව', 'நிறுத்தப் பட்டியல்')} onPress={() => router.dismissTo('/stops')} />{n && <B kind="plain" h={48} s={14} icon={Navigation} style={{ flex: 1, paddingHorizontal: 6 }} title={x('Directions', 'පාර පෙන්වන්න', 'வழிகாட்டு')} onPress={() => navigateTo(n)} />}</Row>
      </View>
    </Screen>
  )
}

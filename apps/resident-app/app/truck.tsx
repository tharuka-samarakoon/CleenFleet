import { clock } from '@cleenfleet/shared'
import { Avatar, Btn, Card, Empty, Head, Row, Screen, T, Tag, toast, useApp } from '@cleenfleet/ui'
import { router } from 'expo-router'
import { Bell, BellRing, Check, Clock, House, Phone, RefreshCw, Route, Truck, TriangleAlert } from 'lucide-react-native'
import { Linking, Pressable, View } from 'react-native'
import { goBack } from '../lib/auth'
import { useResident } from '../lib/data'
import { far, minsTo, Offline } from '../lib/parts'
import { askToNotify } from '../lib/reminders'

export default function TruckPage() {
  const { x, c } = useApp(), { home, line, prefs, five, setFive } = useResident(), h = home.data!, tk = h.truck
  const round = (Icon: typeof Phone, label: string, run: () => void) => <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={run} hitSlop={4} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.soft, alignItems: 'center', justifyContent: 'center' }}><Icon size={19} color={c.accent} /></Pressable>
  if (!tk) return <Screen tab="track" head={<Head title={x('Truck', 'ට්‍රක් එක', 'வண்டி')} back={() => goBack('/track')} />}><Empty icon={Truck} title={x('No Active Truck Right Now', 'දැන් ට්‍රක් එකක් පාරේ නෑ', 'இப்போது வண்டி இல்லை')}><Btn title={x('View Schedule', 'දවස් බලන්න', 'அட்டவணை')} onPress={() => router.push('/schedule')} /></Empty></Screen>
  const now = line.find((s) => !s.log), done = line.filter((s) => s.log).length, on = five === h.trip_id
  const guess = (seq: number) => (h.eta ? clock(new Date(new Date(h.eta).getTime() + (seq - h.stop.seq) * 4 * 60000)) : null)
  return (
    <Screen tab="track" strip={<Offline />} head={<Head title={`${x('Truck', 'ට්‍රක්', 'வண்டி')} #${tk.code}`} chip={<Tag icon={Route} bg={c.soft} fg={c.accent} text={`${x('Route', 'මාර්ගය', 'பாதை')} ${h.route.code} • ${h.route.area}`} />} back={() => goBack('/track')} right={round(RefreshCw, x('Refresh', 'අලුත් කරන්න', 'புதுப்பி'), home.reload)} />}>
      <Card><Row><Avatar name={tk.driver ?? '–'} path={tk.photo} size={48} /><View style={{ flex: 1 }}><T f="M8" s={16}>{tk.driver}</T><T s={13} color={c.muted}>{tk.model} • {tk.plate}</T></View>{h.council.phone && round(Phone, x('Call the council', 'සභාවට කතා කරන්න', 'சபையை அழை'), () => Linking.openURL(`tel:${h.council.phone}`))}</Row></Card>
      <Card><View style={{ flexDirection: 'row' }}>{([[Clock, h.eta ? `${minsTo(h.eta)} min` : '–', h.eta ? `${x('Arrives', 'එන්නේ', 'வரும்')} ${clock(h.eta)}` : x('Arrival', 'එන වේලාව', 'வருகை')], [Route, h.metres != null ? far(h.metres, prefs.miles) : '–', x('Distance', 'දුර', 'தூரம்')]] as const).map(([Icon, v, k]) => <View key={k} style={{ flex: 1, alignItems: 'center', gap: 3 }}><Icon size={19} color={c.accent} /><T f="M8" s={18}>{v}</T><T s={12} color={c.muted}>{k}</T></View>)}</View></Card>
      <Card style={{ gap: 14 }}><Row style={{ justifyContent: 'space-between' }}><T f="M8" s={16}>{x("Today's Stops", 'අද නවතින තැන්', 'இன்றைய நிறுத்தங்கள்')}</T><Tag icon={Check} text={x(`${done} of ${line.length} done`, `${line.length}න් ${done}ක් ඉවරයි`, `${line.length} இல் ${done} முடிந்தது`)} /></Row>
        <View>{line.map((s, i) => { const mine = s.id === h.stop.id, here = s.id === now?.id, bad = s.log && s.log.status !== 'collected', Icon = s.log ? (bad ? TriangleAlert : Check) : here ? Truck : mine ? House : Clock, full = !!s.log || here; return (
          <View key={s.id} style={{ flexDirection: 'row', gap: 12, minHeight: i < line.length - 1 ? 50 : 34 }}>
            {i < line.length - 1 && <View style={{ position: 'absolute', left: 12, top: 26, bottom: 0, width: 2, backgroundColor: s.log ? c.go : c.line }} />}
            <View style={{ width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: bad ? c.amber : s.log ? c.go : here ? '#14532d' : c.card, borderWidth: full ? 0 : 1.5, borderColor: mine ? c.accent : c.dash }}><Icon size={13} color={full ? '#fff' : mine ? c.accent : c.faint} /></View>
            <View style={{ flex: 1, marginTop: -1 }}><T f="I7">{mine ? `${h.home.address} · ${x('Your Home', 'ඔබේ ගෙදර', 'உங்கள் வீடு')}` : s.name}</T>
              <T f={mine && !s.log ? 'I6' : 'I4'} s={12} color={bad ? c.amber : s.log || here ? c.green : mine ? c.amber : c.muted}>{s.log ? `${s.log.status === 'collected' ? x('Collected', 'ගත්තා', 'சேகரித்தது') : s.log.status === 'skipped' ? x('No bins out', 'බඳුන් තිබුණේ නෑ', 'தொட்டி இல்லை') : x('Road blocked', 'පාර වහලා', 'சாலை மூடல்')} • ${clock(s.log.logged_at)}` : here && !h.stale ? x('Truck is on this stretch now', 'ට්‍රක් එක දැන් මෙතන', 'வண்டி இப்போது இங்கே') : mine ? `${x('Your stop', 'ඔබේ තැන', 'உங்கள் நிறுத்தம்')}${h.eta ? ` • ETA ${clock(h.eta)}` : ''}` : `${x('Upcoming', 'ඊළඟට', 'அடுத்து')}${guess(s.seq) ? ` • ${guess(s.seq)}` : ''}`}</T></View>
          </View>) })}</View>
      </Card>
      {h.eta && <Btn icon={on ? BellRing : Bell} kind={on ? 'line' : 'main'} title={on ? x('We will alert you 5 min before', 'විනාඩි 5කට කලින් කියන්නම්', '5 நிமிடம் முன் அறிவிப்போம்') : x('Alert me when 5 min away', 'විනාඩි 5ක් දුර වෙද්දී කියන්න', '5 நிமிட தூரத்தில் அறிவி')} onPress={async () => { if (on) return setFive(null); if (!(await askToNotify())) toast(x('Notifications are off on this phone', 'දැනුම්දීම් වහලා', 'அறிவிப்புகள் முடக்கம்'), undefined, x('Turn them on in the phone settings.', 'දුරකථනයේ සැකසුම් වලින් දාන්න.', 'ஃபோன் அமைப்புகளில் இயக்கவும்.'), true); setFive(h.trip_id) }} />}
    </Screen>
  )
}

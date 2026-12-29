import { clock, must } from '@cleenfleet/shared'
import { Avatar, Btn, db, Map, Place, Row, Screen, T, Tag, useAct, useApp } from '@cleenfleet/ui'
import { router } from 'expo-router'
import { ChevronLeft, CircleCheck, Compass, Phone, RotateCw, Truck, WifiOff } from 'lucide-react-native'
import { useState } from 'react'
import { Linking, Pressable, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { goBack } from '../lib/auth'
import { useResident } from '../lib/data'
import { waste, wasteName } from '../lib/looks'
import { areaText, far, minsTo, useNext, useWhen } from '../lib/parts'

const float = { borderRadius: 16, shadowColor: '#0f172a', shadowOpacity: 0.14, shadowRadius: 12, shadowOffset: { width: 0, height: 3 }, elevation: 4 }
export default function Track() {
  const { x, c } = useApp(), { home, line, prefs, slots } = useResident(), h = home.data!, safe = useSafeAreaInsets(), next = useNext(), when = useWhen(), [follow, setFollow] = useState(prefs.follow), [busy, act] = useAct(), [size, setSize] = useState(300)
  const tk = h.truck, on = !!h.trip_id, W = tk?.waste ?? h.today?.waste ?? next?.slot?.waste ?? 'wet'
  const now = line.find((s) => !s.log), done = [...line].reverse().find((s) => s.log), mine = line.find((s) => s.id === h.stop.id)
  const steps = [done && [done.name, x('(Done)', '(ඉවරයි)', '(முடிந்தது)')], now && [now.name, x('(Current)', '(දැන්)', '(இப்போது)')], mine && mine.id !== now?.id && !mine.log && [mine.name, x('(Your street)', '(ඔබේ පාර)', '(உங்கள் தெரு)')]].filter(Boolean) as [string, string][], cur = done ? 1 : 0
  const icon = (Icon: typeof Phone, label: string, run: () => void, color = c.ink) => <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={6} onPress={run} style={{ width: 40, height: 40, borderRadius: 12, borderWidth: 1, borderColor: c.line, backgroundColor: c.card, alignItems: 'center', justifyContent: 'center' }}><Icon size={19} color={color} /></Pressable>
  return (
    <Screen flat tab="track" under>
      <Map style={{ flex: 1 }} stops={line} truck={tk?.lat ? { lat: tk.lat, lng: tk.lng! } : null} home={h.home} truckLabel={tk?.code ? `#${tk.code}` : undefined} homeLabel={x('Your Home', 'ඔබේ ගෙදර', 'உங்கள் வீடு')} under={size} lost={h.stale} follow={follow && on} traffic={prefs.traffic} />
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 20, right: 20, top: safe.top + 12, gap: 10, zIndex: 900 }}>
        <Row style={{ ...float, backgroundColor: c.card, padding: 10 }}>{icon(ChevronLeft, x('Back', 'ආපහු', 'பின்'), () => goBack('/'))}<View style={{ flex: 1 }}><T f="M8" s={15}>{x('Live Tracking', 'සජීවීව', 'நேரலை')}{tk?.code ? ` - ${x('Truck', 'ට්‍රක්', 'வண்டி')} #${tk.code}` : ''}</T><T s={12} color={c.muted}>{x('Route', 'මාර්ගය', 'பாதை')} {h.route.code} • {h.route.area}</T></View>{icon(h.stale || home.offline ? WifiOff : RotateCw, x('Refresh', 'අලුත් කරන්න', 'புதுப்பி'), home.reload, h.stale || home.offline ? c.red : c.ink)}</Row>
        <View style={{ alignSelf: 'flex-start', backgroundColor: c.card, ...float, borderRadius: 99 }}><Place text={areaText(h)} /></View>
      </View>
      <View onLayout={(e) => setSize(e.nativeEvent.layout.height)} style={{ position: 'absolute', left: on && !h.stale ? 16 : 0, right: on && !h.stale ? 16 : 0, bottom: on && !h.stale ? 12 : 0, zIndex: 900, gap: 11, backgroundColor: c.card, padding: 16, ...float, borderRadius: 24, borderBottomLeftRadius: on && !h.stale ? 24 : 0, borderBottomRightRadius: on && !h.stale ? 24 : 0 }}>
        {!on ? <>
          <Row><View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: c.soft, alignItems: 'center', justifyContent: 'center' }}><Truck size={22} color={c.accent} /></View><View style={{ flex: 1 }}><T f="M8" s={18}>{x('No Active Truck Right Now', 'දැන් ට්‍රක් එකක් පාරේ නෑ', 'இப்போது வண்டி இல்லை')}</T>{next && <T s={13} color={c.muted}>{when(next.date)} • {wasteName(x, next.slot!.waste)} • {next.slot!.start_time.slice(0, 5)}</T>}</View></Row>
          <Btn title={x('View Schedule', 'දවස් බලන්න', 'அட்டவணையைப் பார்')} onPress={() => router.push('/schedule')} />
        </> : h.stale ? <>
          <View style={{ width: 40, height: 5, borderRadius: 3, backgroundColor: c.mint, alignSelf: 'center' }} />
          <T f="M8" s={24} center>{x('Truck Location Unavailable', 'ට්‍රක් එක තියෙන තැන පේන්නේ නෑ', 'வண்டியின் இடம் கிடைக்கவில்லை')}</T>
          <T center h={21} color={c.muted}>{x(`Truck #${tk?.code} is temporarily out of GPS range. Check your connection or view scheduled time.`, `ට්‍රක් #${tk?.code} එකේ GPS සංඥාව දැනට නෑ. නියමිත වේලාව බලන්න.`, `வண்டி #${tk?.code} தற்காலிகமாக GPS இல்லை. திட்டமிட்ட நேரத்தைப் பார்க்கவும்.`)}{h.seen_at ? ` ${x('Last seen', 'අන්තිමට දැක්කේ', 'கடைசியாக')} ${clock(h.seen_at)}.` : ''}</T>
          {h.sighting && <Tag tone="blue" text={x(`A neighbour saw it at ${clock(h.sighting.at)} near ${h.sighting.street}`, `අසල්වැසියෙක් ${clock(h.sighting.at)} ට ${h.sighting.street} ළඟදී දැක්කා`, `அயலவர் ${clock(h.sighting.at)} க்கு ${h.sighting.street} அருகில் பார்த்தார்`)} />}
          <Btn title={x('Retry Connection', 'ආයෙ උත්සාහ කරන්න', 'மீண்டும் இணை')} busy={busy === 're'} onPress={() => act('re', async () => { await home.reload() })} />
          <Btn kind="plain" h={46} s={14} title={x('View Scheduled Time', 'නියමිත වේලාව', 'திட்டமிட்ட நேரம்')} onPress={() => router.push('/schedule')} />
          <Btn kind="plain" title={x('I spotted the truck', 'මම ට්‍රක් එක දැක්කා', 'நான் வண்டியைப் பார்த்தேன்')} busy={busy === 'saw'} onPress={() => act('saw', async () => { await must(db.rpc('saw_truck', { p_stop: h.stop.id })); home.reload(); router.push('/spotted') })} />
        </> : <>
          <Pressable accessibilityRole="button" accessibilityLabel={x('Truck details', 'ට්‍රක් එකේ විස්තර', 'வண்டி விவரங்கள்')} onPress={() => router.push('/truck')}><Row><Avatar name={tk?.driver ?? '–'} path={tk?.photo} /><View style={{ flex: 1 }}><Row gap={5}><T f="M8" s={16}>{tk?.driver}</T><CircleCheck size={15} color={c.green} /></Row><T s={13} color={c.muted}>{tk?.model} • {tk?.plate}</T></View>{h.council.phone && icon(Phone, x('Call the council', 'සභාවට කතා කරන්න', 'சபையை அழை'), () => Linking.openURL(`tel:${h.council.phone}`))}</Row></Pressable>
          <Row style={{ justifyContent: 'space-between' }}><T f="M8" s={24}>{h.eta ? x(`${minsTo(h.eta)} mins away`, `විනාඩි ${minsTo(h.eta)}කින්`, `${minsTo(h.eta)} நிமிடம்`) : mine?.log ? x('Already been here', 'ඇවිත් ගියා', 'வந்து சென்றது') : '–'}</T>{h.metres != null && <T s={13} color={c.muted}>{far(h.metres, prefs.miles)} {x('remaining', 'දුරයි', 'மீதம்')}</T>}</Row>
          {steps.length > 1 && <View style={{ gap: 6 }}><View style={{ height: 14, justifyContent: 'center' }}><View style={{ height: 3, borderRadius: 2, backgroundColor: c.mint }} /><View style={{ position: 'absolute', height: 3, borderRadius: 2, backgroundColor: c.accent, width: `${(cur / (steps.length - 1)) * 100}%` }} /><View style={{ position: 'absolute', left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>{steps.map((_, i) => <View key={i} style={{ width: i === cur ? 14 : 9, height: i === cur ? 14 : 9, borderRadius: 7, borderWidth: i === cur ? 3 : 0, borderColor: c.accent, backgroundColor: i === cur ? c.card : i < cur ? c.accent : c.mint }} />)}</View></View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>{steps.map(([n, w], i) => <T key={n} f={i === cur ? 'I7' : 'I5'} s={12} color={i === cur ? c.ink : c.muted} style={{ flex: 1, textAlign: i === 0 ? 'left' : i === steps.length - 1 ? 'right' : 'center' }}>{n} {w}</T>)}</View></View>}
          <Row gap={8} style={{ flexWrap: 'wrap' }}><Tag tone={waste[W].tone} text={wasteName(x, W)} />{h.delay && <Tag tone="amber" text={x('Running late', 'ප්‍රමාදයි', 'தாமதம்')} />}</Row>
          <Row gap={8}><Btn style={{ flex: 1, paddingHorizontal: 8 }} h={46} s={13} icon={Compass} title={x('Track Live Route', 'පාර බලන්න', 'நேரலைப் பாதை')} accessibilityState={{ selected: follow }} onPress={() => { setFollow(true); home.reload() }} /><Btn kind="plain" style={{ flex: 1, paddingHorizontal: 8 }} h={46} s={13} title={x('View Collection Details', 'විස්තර බලන්න', 'சேகரிப்பு விவரங்கள்')} disabled={!slots.length} onPress={() => router.push({ pathname: '/collection', params: { date: new Date().toISOString() } })} /></Row>
        </>}
      </View>
    </Screen>
  )
}

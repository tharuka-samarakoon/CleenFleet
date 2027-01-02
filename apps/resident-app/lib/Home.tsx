import { clock, dayMonth, spanText } from '@cleenfleet/shared'
import { art, Btn, Card, Dot, Draw, Hero, Label, Map, Row, Screen, T, Tag, useApp } from '@cleenfleet/ui'
import type { Drawing } from '@cleenfleet/ui/src/drawings'
import { router } from 'expo-router'
import { ArrowRight, Bell, CircleCheck, Clock, Lightbulb, MapPin, RefreshCw, TriangleAlert, Truck, WifiOff } from 'lucide-react-native'
import { useState } from 'react'
import { Image, Pressable, StyleSheet, View } from 'react-native'
import { useResident } from './data'
import { wasteName } from './looks'
import { areaText, minsTo, Offline, Tip, useNext, useWhen } from './parts'

export function Home() {
  const { x, c, lang } = useApp(), { home, me, unread, line } = useResident(), h = home.data!, next = useNext(), when = useWhen(), [seen, setSeen] = useState(false)
  const liveWaste = h.trip_id && ['onway', 'near'].includes(h.state) ? h.truck?.waste : null
  const first = me.data?.full_name.split(' ')[0] ?? '', live = !!h.trip_id && !['collected', 'skipped', 'blocked'].includes(h.state), at = line.find((s) => !s.log)
  const head = (
    <Row style={{ backgroundColor: c.card, paddingHorizontal: 20, paddingTop: 10, paddingBottom: 14, borderBottomWidth: 1, borderColor: c.line }}>
      <View style={{ flex: 1, gap: 2 }}><T f="M8" s={24} accessibilityRole="header">{x('Ayubowan', 'ආයුබෝවන්', 'வணக்கம்')}{first ? `, ${first}!` : '!'}</T><Row gap={4}><MapPin size={14} color={c.accent} /><T f="I5" s={13} color={c.muted}>{areaText(h)}</T></Row></View>
      <Pressable accessibilityRole="button" accessibilityLabel={x('Notifications', 'දැනුම්දීම්', 'அறிவிப்புகள்')} hitSlop={6} onPress={() => router.push('/notices')} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c.soft, alignItems: 'center', justifyContent: 'center' }}><Bell size={19} color={c.accent} />{unread > 0 && <View style={{ position: 'absolute', top: 8, right: 9, width: 8, height: 8, borderRadius: 4, backgroundColor: '#dc2626' }} />}</Pressable>
    </Row>
  )
  if (home.offline && !seen) return (
    <Screen head={head} strip={<Offline />} tab="home" gap={14}>
      <View style={{ height: 20 }} /><Hero ring icon={WifiOff} size={22} title={x('No internet connection', 'අන්තර්ජාලය නෑ', 'இணைய இணைப்பு இல்லை')} text={x("We can't reach CleenFleet right now. Check your mobile data or Wi-Fi. A report you write is kept on this phone until you are back online.", 'CleenFleet එකට සම්බන්ධ වෙන්න බෑ. දත්ත හෝ Wi-Fi බලන්න. ලියන පැමිණිල්ලක් දුරකථනයේ තියාගන්නවා.', 'CleenFleet ஐ அணுக முடியவில்லை. இணையத்தைச் சரிபார்க்கவும். எழுதும் புகார் இந்த ஃபோனில் சேமிக்கப்படும்.')} />
      <Card style={{ gap: 12 }}><Row style={{ justifyContent: 'space-between' }}><Label>{x('Last known update', 'අන්තිමට දන්න දේ', 'கடைசித் தகவல்')}</Label>{home.at && <Tag tone="grey" icon={Clock} text={`${x('Saved', 'සුරැකි', 'சேமித்தது')} ${clock(new Date(home.at))}`} />}</Row><Row><Dot icon={Truck} size={40} /><View style={{ flex: 1 }}><T f="I7">{h.truck?.code && at ? x(`Truck #${h.truck.code} near ${at.name}`, `ට්‍රක් #${h.truck.code} ${at.name} ළඟ`, `வண்டி #${h.truck.code} ${at.name} அருகில்`) : x('No truck on the road', 'ට්‍රක් එකක් පාරේ නෑ', 'வண்டி இல்லை')}</T>{next && <T s={12} color={c.muted}>{x('Next collection', 'ඊළඟ එකතුව', 'அடுத்த சேகரிப்பு')}: {when(next.date)}, {spanText(next.slot!.start_time, next.slot!.end_time)}</T>}</View></Row></Card>
      <Btn icon={RefreshCw} title={x('Try Again', 'ආයෙ උත්සාහ කරන්න', 'மீண்டும் முயற்சி')} onPress={home.reload} /><Btn kind="text" title={x('Show saved info', 'සුරැකි තොරතුරු පෙන්නන්න', 'சேமித்த தகவலைக் காட்டு')} onPress={() => setSeen(true)} />
    </Screen>
  )
  const quick: [Drawing, string, string, boolean?][] = [
    ['track', x('Track Truck', 'ට්‍රක් එක', 'வண்டி'), '/track'], ['warn', x('Report Issue', 'පැමිණිල්ලක්', 'புகார்'), '/report', true], ['calendar', x('Schedule', 'දවස්', 'அட்டவணை'), '/schedule'],
    ['book', x('Waste Guide', 'කසළ වෙන් කිරීම', 'கழிவு வழிகாட்டி'), '/guide'], ['file', x('My Reports', 'මගේ පැමිණිලි', 'என் புகார்கள்'), '/reports'], ['bulb', x('Eco Tips', 'ඉඟි', 'குறிப்புகள்'), '/tips'],
  ]
  return (
    <Screen head={head} strip={<Offline />} tab="home">
      {/* The waste type and the time window come first. */}
      <Pressable accessibilityRole="button" accessibilityLabel={x('Next collection', 'ඊළඟ එකතුව', 'அடுத்த சேகரிப்பு')} disabled={!next && !liveWaste} onPress={() => liveWaste ? router.push('/track') : router.push({ pathname: '/collection', params: { date: next!.date.toISOString() } })} style={{ minHeight: 148, borderRadius: 16, overflow: 'hidden', backgroundColor: '#14532d', padding: 16, gap: 5 }}>
        <Image source={art.leaves} style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]} resizeMode="cover" /><View style={[StyleSheet.absoluteFill, { backgroundColor: '#0b3d2033' }]} />
        <View style={{ alignSelf: 'flex-start', paddingVertical: 2 }}><T f="I7" s={11} color="#fff" style={{ letterSpacing: 0.4 }}>{liveWaste ? x('COLLECTING NOW', 'දැන් එකතු කරන්නේ', 'இப்போது சேகரிப்பு') : x('NEXT COLLECTION', 'ඊළඟ එකතුව', 'அடுத்த சேகரிப்பு')}</T></View>
        {liveWaste ? <>
          <T f="M8" s={24} color="#fff">{wasteName(x, liveWaste)}</T>
          <T f="I6" s={14} color="#f0fdf4">{x('Today', 'අද', 'இன்று')} · {h.route.code} · {h.stop.name}</T>
        </> : next ? <><T f="M8" s={24} color="#fff">{wasteName(x, next.slot!.waste)}</T><T f="I6" s={14} color="#f0fdf4">{when(next.date)}{when(next.date) !== dayMonth(lang, next.date) ? `, ${dayMonth(lang, next.date)}` : ''} • {spanText(next.slot!.start_time, next.slot!.end_time)}</T></> : <T f="M8" s={22} color="#fff">{x('No pickup days yet', 'තාම දවස් දාලා නෑ', 'நாட்கள் இன்னும் இல்லை')}</T>}
        {(next || liveWaste) && <View style={{ alignSelf: 'flex-start', marginTop: 4, flexDirection: 'row', gap: 7, alignItems: 'center', borderRadius: 99, borderWidth: 1, borderColor: '#fff', paddingHorizontal: 14, paddingVertical: 5 }}><T f="I6" s={13} color="#fff">{x('View Details', 'විස්තර', 'விவரங்கள்')}</T><ArrowRight size={15} color="#fff" /></View>}
      </Pressable>
      {live ? <Card pad={0} style={{ overflow: 'hidden' }} label={x('Live tracking', 'සජීවීව බලන්න', 'நேரலை')} onPress={() => router.push(h.state === 'near' && !h.stale ? '/near' : '/track')}>
        <View style={{ height: 124 }} pointerEvents="none"><Map style={{ flex: 1 }} stops={line} truck={h.truck?.lat ? { lat: h.truck.lat, lng: h.truck.lng! } : null} home={h.home} lost={h.stale} /><View style={{ position: 'absolute', top: 12, left: 12, zIndex: 900, borderRadius: 99, backgroundColor: c.card, paddingHorizontal: 11, paddingVertical: 5 }}><T f="I7" s={12}>{x('LIVE TRACKING', 'සජීවීව', 'நேரலை')}</T></View></View>
        <Row style={{ padding: 13 }}><View style={{ flex: 1, gap: 2 }}><Row gap={6}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: h.stale ? c.amber : '#22c55e' }} /><T f="I7">{x('Truck', 'ට්‍රක්', 'வண்டி')} #{h.truck?.code} • {h.stale ? x('No signal', 'සංඥාව නෑ', 'சிக்னல் இல்லை') : h.state === 'near' ? x('Nearby', 'ළඟයි', 'அருகில்') : x('On Route', 'පාරේ', 'வழியில்')}</T></Row>
          <T s={13} color={h.delay ? c.amber : c.muted}>{h.eta ? `${x('Est. Arrival', 'එන වේලාව', 'வரும் நேரம்')}: ${clock(h.eta)} (${x(`${minsTo(h.eta)} mins away`, `විනාඩි ${minsTo(h.eta)}කින්`, `${minsTo(h.eta)} நிமிடம்`)})` : x('Arrival time paused until the signal returns', 'සංඥාව එනකං වේලාව නෑ', 'சிக்னல் வரும் வரை நேரம் இல்லை')}{h.delay ? ` • ${x('Running late', 'ප්‍රමාදයි', 'தாமதம்')}` : ''}</T></View>
          <View style={{ flexDirection: 'row', gap: 5, alignItems: 'center', borderRadius: 99, backgroundColor: c.brand, paddingHorizontal: 13, paddingVertical: 7 }}><T f="I6" s={13} color={c.onBrand}>{x('Track Live', 'බලන්න', 'பார்')}</T><ArrowRight size={14} color={c.onBrand} /></View></Row>
      </Card> : h.state === 'collected' ? <Card><Row><Dot icon={CircleCheck} tone="green" /><View style={{ flex: 1 }}><T f="M7" s={16}>{x('Collected today', 'අද කසළ ගත්තා', 'இன்று சேகரிக்கப்பட்டது')}</T><T s={13} color={c.muted}>{h.collected_at ? clock(h.collected_at) : ''} • {h.stop.name}</T></View></Row></Card>
        : ['missed', 'skipped', 'blocked'].includes(h.state) ? <Card><Row><Dot icon={TriangleAlert} tone="red" /><View style={{ flex: 1 }}><T f="M7" s={16}>{h.state === 'blocked' ? x('The road was blocked', 'පාර වහලා තිබුණා', 'சாலை மூடப்பட்டிருந்தது') : x('Not collected today', 'අද කසළ ගත්තේ නෑ', 'இன்று சேகரிக்கவில்லை')}</T><T s={13} color={c.muted}>{x('Tell the council in a few taps.', 'සභාවට කියන්න.', 'சபையிடம் தெரிவிக்கவும்.')}</T></View><Btn h={38} s={13} r={99} title={x('Report', 'කියන්න', 'புகார்')} onPress={() => router.push({ pathname: '/report', params: { type: 'missed' } })} /></Row></Card>
          : <Card><Row><Dot icon={Truck} /><View style={{ flex: 1 }}><T f="M7" s={16}>{x('Truck not on route', 'දැන් ට්‍රක් එකක් පාරේ නෑ', 'இப்போது வண்டி இல்லை')}</T>{next && <T s={13} color={c.muted}>{x('Tracking starts', 'සජීවීව පෙන්නන්නේ', 'நேரலை தொடங்கும்')} {when(next.date).toLowerCase()} {x('at', '·', '·')} {spanText(next.slot!.start_time, next.slot!.end_time).split(' – ')[0]}</T>}</View></Row></Card>}
      <T f="M8" s={16} style={{ marginTop: 2 }}>{x('Quick Access', 'ඉක්මනින්', 'விரைவு அணுகல்')}</T>
      {[quick.slice(0, 3), quick.slice(3)].map((r, i) => <Row key={i} gap={8}>{r.map(([d, label, to]) => <Card key={d} pad={8} label={label} onPress={() => router.push(to as '/track')} style={{ flex: 1, minHeight: 82, alignItems: 'center', justifyContent: 'center', gap: 8 }}><View style={{ width: 34, height: 34, alignItems: 'center', justifyContent: 'center' }}><Draw name={d} w={28} /></View><T f="I6" s={12} center>{label}</T></Card>)}</Row>)}
      <Tip icon={Lightbulb} title={x('Tip of the Day', 'අද ඉඟිය', 'இன்றைய குறிப்பு')} text={x('Drain kitchen waste before disposal.', 'කුස්සියේ කසළ දාන්න කලින් වතුර බේරන්න.', 'சமையலறைக் கழிவின் நீரை வடித்த பின் போடவும்.')} />
    </Screen>
  )
}

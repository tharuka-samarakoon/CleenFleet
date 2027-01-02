import { clock, must } from '@cleenfleet/shared'
import type { Incident } from '@cleenfleet/types'
import { art, Card, db, Line, Link, Map, Note, Pills, Row, Screen, Sheet, T, useAct, useApp } from '@cleenfleet/ui'
import { router, useLocalSearchParams } from 'expo-router'
import { ArrowRight, BatteryLow, BatteryMedium, Building2, CircleCheck, Clock, Flag, LocateFixed, LocateOff, Map as MapIcon, Navigation, Scale, TriangleAlert, WifiOff, type LucideIcon } from 'lucide-react-native'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Image, View } from 'react-native'
import { useDriver } from './data'
import { areaOf, B, Chip, Initials, LogoBar, span, spanShort, Strips } from './parts'

const Panel = ({ children }: { children: ReactNode }) => <View style={{ borderRadius: 16, borderWidth: 1, borderColor: '#1e6848', backgroundColor: '#10472f', padding: 16, gap: 8 }}>{children}</View>
const Pill = ({ text }: { text: string }) => <View style={{ paddingVertical: 4 }}><T f="I6" s={12} color="#fff">{text}</T></View>

function shiftWindow(slot: { start_time: string; end_time: string } | null): 'rest' | 'early' | 'ok' | 'late' {
  if (!slot) return 'rest'
  const now = new Date(), cur = now.getHours() * 60 + now.getMinutes()
  const mins = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m }
  const a = mins(slot.start_time), b = mins(slot.end_time)
  if (cur < a - 30) return 'early'
  if (cur > b) return 'late'
  return 'ok'
}

export function Dashboard() { return useDriver().active ? <OnDuty /> : <OffDutyHome /> }

/** Before the shift: today's work and one main button. */
function OffDutyHome() {
  const { x, c, t } = useApp(), d = useDriver(), { me, driver, truck, route, slot } = d.w!, { ready } = useLocalSearchParams<{ ready?: string }>(), [busy, act] = useAct(), open = ready === '1'
  const [extraAsk, setExtraAsk] = useState(false)
  const shut = () => router.setParams({ ready: '' })
  const win = shiftWindow(slot), offWindow = win === 'early' || win === 'late'
  const wasteText = d.waste ? t(d.waste) : !slot ? x('No collection scheduled', 'අද කසළ එකතුවක් නෑ', 'இன்று சேகரிப்பு இல்லை') : '–'
  const approved = d.w!.check?.status === 'passed'
  const start = () => act('start', async () => {
    if (!approved || !d.waste || d.offline) return
    const p = d.plan; await must(db.rpc('start_trip', { p_waste: d.waste, p_crew: p.crew ?? d.w!.crew.map((m) => m.full_name), p_checks: p.checks, p_photo: p.photo })); shut(); await d.reload() })
  // The shift has ended but the load is not weighed yet.
  const drop = d.trip?.dropoff_status === 'none'
  const dock = d.finished && !drop ? <B kind="line" after={ArrowRight} title={x('View shift summary', 'අද වැඩ සාරාංශය', 'பணிச் சுருக்கம்')} onPress={() => router.push('/finished')} />
    : drop ? <><B icon={Scale} title={x('Continue to drop-off', 'බර කිරන්න යන්න', 'எடை பதிவுக்குச் செல்')} onPress={() => router.push('/dropoff')} />{d.left > 0 && <B kind="plain" disabled={d.offline} title={x('Continue the route', 'ගමන දිගටම යන්න', 'பாதையைத் தொடர்')} onPress={() => router.setParams({ ready: '1' })} />}</>
      : !slot ? <B kind="plain" disabled={d.offline} title={x('Start extra shift', 'අමතර වැඩ වාරයක් අරඹන්න', 'கூடுதல் பணி தொடங்கு')} onPress={() => setExtraAsk(true)} />
        : <B after={ArrowRight} disabled={d.offline || !approved} title={x('Start shift', 'වැඩ අරඹන්න', 'பணியைத் தொடங்கு')} onPress={() => router.push('/crew')} />
  return (
    <Screen tab="home" head={<LogoBar />} strip={<Strips />} dock={dock}>
      <Panel>
        <Row style={{ justifyContent: 'space-between' }}><Pill text={x("Today's route", 'අද මාර්ගය', 'இன்றைய பாதை')} /><T f="I7" color="#fff">{slot ? spanShort(slot.start_time, slot.end_time) : x('Rest day', 'නිවාඩු දවසක්', 'ஓய்வு நாள்')}</T></Row>
        <T f="M7" s={30} color="#fff">{x('Route', 'මාර්ගය', 'பாதை')} {route!.code}</T><T s={15} color="#d6eadf">{areaOf(route)}</T><T s={12} color="#d6eadf" numberOfLines={1}>{d.stops.length} {x('stops', 'නැවතුම්', 'நிறுத்தங்கள்')} · {d.stops.filter((_, i) => i % 3 === 0).map((s) => s.name).join(', ')}</T>
        <View style={{ height: 111, borderRadius: 12, overflow: 'hidden' }}><Map style={{ flex: 1 }} stops={d.stops} /></View>
      </Panel>
      {d.offline && !d.trip && !d.finished && <Note tone="amber" icon={WifiOff} title={x('Offline — cannot start shift', 'අන්තර්ජාලය නෑ — වැඩ ඇරඹිය නොහැක', 'இணைப்பில்லை — பணியைத் தொடங்க முடியாது')} text={x('Connect to the internet to start your shift. Once started, stops can be saved offline.', 'වැඩ ආරම්භ කරන්න අන්තර්ජාලය අවශ්‍යයි. පටන් ගත්තට පස්සේ offline වුණත් නැවතුම් සලකුණු කළ හැකියි.', 'பணியைத் தொடங்க இணையம் தேவை. தொடங்கிய பின் இணைப்பில்லாமலும் பதியலாம்.')} />}
      {!slot && !d.trip && !d.finished && <Note tone="blue" icon={Clock} title={x('Rest day · No collection scheduled', 'නිවාඩු දවසක් · කසළ එකතුවක් නෑ', 'ஓய்வு நாள் · சேகரிப்பு இல்லை')} text={x('There is no scheduled route today. Only start an extra shift if instructed by the council.', 'අද සැලසුම් කළ ගමනක් නෑ. සභාවෙන් දැනුම් දුන්නොත් පමණක් අමතර වැඩ වාරයක් අරඹන්න.', 'இன்று திட்டமிட்ட சேகரிப்பு இல்லை. சபை அறிவுறுத்தினால் மட்டும் கூடுதல் பணி தொடங்கவும்.')} />}
      {slot && !d.trip && !d.finished && offWindow && <Note tone="amber" icon={Clock} title={win === 'early' ? x('Shift starts later today', 'වැඩ වාරය තවම ආරම්භ වී නෑ', 'பணி நேரம் இன்னும் தொடங்கவில்லை') : x('Outside scheduled shift hours', 'නියමිත වේලාවෙන් පිට', 'திட்டமிட்ட நேரத்திற்கு வெளியே')} text={x(`Scheduled window is ${spanShort(slot.start_time, slot.end_time)}. Starting now will be recorded as an off-schedule shift.`, `නියමිත වේලාව ${spanShort(slot.start_time, slot.end_time)}. දැන් පටන් ගත්තොත් වේලාවෙන් පිට වාරයක් ලෙස සටහන් වේ.`, `திட்டமிட்ட நேரம் ${spanShort(slot.start_time, slot.end_time)}. இப்போது தொடங்கினால் நேரத்திற்கு வெளியேயான பணியாகப் பதிவாகும்.`)} />}
      {drop && <Note tone="amber" icon={Scale} title={x('Drop-off not recorded yet', 'බර තාම දාලා නෑ', 'எடை இன்னும் பதிவாகவில்லை')} text={d.left ? x(`${d.left} stops are left. Continue the route or weigh the load.`, `නැවතුම් ${d.left}ක් ඉතිරියි. දිගටම යන්න, නැත්නම් බර කිරන්න.`, `${d.left} நிறுத்தங்கள் மீதம். தொடரவும் அல்லது எடை பதியவும்.`) : x('Weigh the load to finish the shift.', 'වැඩ ඉවර කරන්න බර කිරන්න.', 'பணியை முடிக்க எடை பதியவும்.')} />}
      <Card style={{ gap: 12 }}>
        <Row><Initials name={me.full_name} size={34} /><View style={{ flex: 1 }}><T f="M7" s={16}>{me.full_name}</T><T s={12} color={c.muted}>{driver.code} · {d.w!.check?.status === 'passed' ? x('Verified driver', 'තහවුරු රියදුරු', 'சரிபார்க்கப்பட்ட ஓட்டுநர்') : d.w!.check?.status === 'waiting' ? x('Pending supervisor review', 'අධීක්ෂක පරීක්ෂාවේ', 'மேற்பார்வையாளர் ஆய்வில்') : x('Driver', 'රියදුරු', 'ஓட்டுநர்')}</T></View></Row>
        <Row><Image source={art.truck} style={{ width: 72, height: 52, borderRadius: 8 }} /><View style={{ flex: 1 }}><T f="M7">{x('Truck', 'ට්‍රක්', 'வண்டி')} {truck!.code}</T><T s={12} color={c.muted}>{truck!.model} · {truck!.plate}</T></View></Row>
      </Card>
      <Card pad={13}><Row><View style={{ flex: 1 }}><T s={12} color={c.muted}>{x('Collection type', 'කසළ වර්ගය', 'கழிவு வகை')}</T><T f="M7" s={16}>{wasteText}</T></View>{!d.trip && <Link s={14} title={x('Change', 'වෙනස් කරන්න', 'மாற்று')} style={{ padding: 8 }} onPress={() => router.push('/waste')} />}</Row></Card>
      <Row><B kind="plain" h={48} s={15} style={{ flex: 1, paddingHorizontal: 6 }} title={x('Duty schedule', 'වැඩ දින', 'பணி அட்டவணை')} onPress={() => router.push('/duty')} /><B kind="plain" h={48} s={15} style={{ flex: 1, paddingHorizontal: 6 }} title={x('Truck details', 'ට්‍රක් විස්තර', 'வண்டி விவரம்')} onPress={() => router.push('/truck')} /></Row>
      <Sheet open={extraAsk} close={() => setExtraAsk(false)} icon={TriangleAlert} tone="amber" title={x('Start extra shift on rest day?', 'නිවාඩු දවසේ අමතර වැඩ අරඹන්නද?', 'ஓய்வு நாளில் கூடுதல் பணியா?')} sub={x('No collection is scheduled today', 'අද කසළ එකතුවක් සැලසුම් කරලා නෑ', 'இன்று சேகரிப்பு திட்டமிடப்படவில்லை')}>
        <Note tone="amber" icon={Clock} text={x('Proceed only if your council supervisor instructed you to run an extra collection today.', 'ඔබේ සභා අධීක්ෂක අද අමතර එකතුවක් කිරීමට දැනුම් දුන්නොත් පමණක් ඉදිරියට යන්න.', 'சபை மேற்பார்வையாளர் அறிவுறுத்தினால் மட்டும் தொடரவும்.')} />
        <B title={!approved ? x('Verify driver', 'රියදුරු තහවුරු කරන්න', 'ஓட்டுநரைச் சரிபார்') : !d.waste ? x('Choose waste type', 'කසළ වර්ගය තෝරන්න', 'கழிவு வகையைத் தேர்ந்தெடு') : x('Continue to shift setup', 'වැඩ සූදානමට යන්න', 'பணித் தயாரிப்புக்குச் செல்')} onPress={() => { setExtraAsk(false); router.push(!approved ? '/face' : d.waste ? '/crew' : '/waste') }} /><B kind="plain" title={t('cancel')} onPress={() => setExtraAsk(false)} />
      </Sheet>
      <Sheet open={open && approved} close={shut} icon={Flag} title={x('Ready to start shift?', 'වැඩ අරඹමුද?', 'பணியைத் தொடங்கலாமா?')} sub={`${x('Route', 'මාර්ගය', 'பாதை')} ${route!.code} · ${truck!.code}`}>
        <View><Line first k={x('Route', 'මාර්ගය', 'பாதை')} v={`${route!.code} · ${route!.area}`} /><Line k={x('Collection stops', 'නැවතුම්', 'நிறுத்தங்கள்')} v={x(`${d.left} stops`, `නැවතුම් ${d.left}`, `${d.left}`)} /><Line k={x('Total distance', 'දුර', 'மொத்த தூரம்')} v={`${d.km.toFixed(1)} km`} /><Line k={x('Waste type', 'කසළ වර්ගය', 'கழிவு வகை')} v={wasteText} /></View>
        {offWindow && slot && <Note tone="amber" icon={Clock} text={x(`Scheduled window is ${spanShort(slot.start_time, slot.end_time)}. This will start as an off-schedule shift.`, `නියමිත වේලාව ${spanShort(slot.start_time, slot.end_time)}. මෙය වේලාවෙන් පිට වැඩ වාරයක් ලෙස ආරම්භ වේ.`, `திட்டமிட்ட நேரம் ${spanShort(slot.start_time, slot.end_time)}. இது நேரத்திற்கு வெளியேயான பணியாகத் தொடங்கும்.`)} />}
        {!d.waste && <B kind="line" title={x('Choose waste type', 'කසළ වර්ගය තෝරන්න', 'கழிவு வகையைத் தேர்ந்தெடு')} onPress={() => { shut(); router.push('/waste') }} />}
        <B disabled={!approved || !d.waste || d.offline} icon={Navigation} title={offWindow ? x('Start off-schedule shift', 'වේලාවෙන් පිට වැඩ අරඹන්න', 'நேரத்திற்கு வெளியே தொடங்கு') : !slot ? x('Start extra shift', 'අමතර වැඩ අරඹන්න', 'கூடுதல் பணி தொடங்கு') : x('Go live & begin route', 'සජීවීව ගමන අරඹන්න', 'நேரலையில் தொடங்கு')} busy={busy === 'start'} onPress={start} /><B kind="plain" title={x('Back', 'ආපසු', 'பின்')} onPress={shut} />
      </Sheet>
    </Screen>
  )
}

/** During the shift: the next stop, and Mark this stop as the main button. */
function OnDuty() {
  const { x, c, t } = useApp(), d = useDriver(), { route, council } = d.w!, [busy, act] = useAct(), [ending, setEnding] = useState(false), [why, setWhy] = useState<Incident | null>(null), total = d.stops.length, done = total - d.left, g = d.gps, b = d.battery
  const delayed = d.trip!.delay_until && new Date(d.trip!.delay_until) > new Date()
  const closeEnd = () => { setEnding(false); setWhy(null) }
  const end = () => act('end', async () => { await d.flush(); if (d.left > 0 && why && !d.offline) { try { await db.rpc('report_incident', { p_kind: why, p_minutes: 0 }) } catch {} } const { error } = await db.rpc('end_trip'); if (error) throw error; closeEnd(); await d.reload(); router.push('/dropoff') })
  // A dying battery opens its page once.
  const low = b.level != null && b.level <= 5 && !b.charging, told = useRef(false)
  useEffect(() => { if (low && !told.current) { told.current = true; router.push('/battery') } }, [low])
  const gps: Record<string, [string, LucideIcon]> = { on: [g.good != null && g.good > 50 ? x('Weak', 'දුර්වලයි', 'பலவீனம்') : x('Strong', 'හොඳයි', 'வலுவானது'), LocateFixed], wait: [x('Searching…', 'හොයනවා…', 'தேடுகிறது…'), LocateFixed], denied: [x('Turned off', 'අක්‍රියයි', 'முடக்கம்'), LocateOff], lost: [x('Lost', 'නැතිවුණා', 'இழந்தது'), LocateOff], off: ['–', LocateOff] }
  const bad = g.state === 'denied' || g.state === 'lost', weak = b.level != null && b.level <= 20
  const tile = (Icon: LucideIcon, k: string, v: string, red: boolean, go?: () => void) => <Card style={{ flex: 1, gap: 4 }} pad={14} label={`${k}: ${v}`} onPress={go}><Icon size={24} color={red ? c.red : c.accent} /><T s={12} color={c.muted} style={{ marginTop: 4 }}>{k}</T><T f="M7" s={17} color={red ? c.red : c.ink}>{v}</T></Card>
  return (
    <Screen tab="home" head={<LogoBar />} strip={<Strips />} dock={<B kind={d.next ? 'redline' : 'main'} icon={d.next ? undefined : Flag} title={x('End shift', 'වැඩ අවසන්', 'பணியை முடி')} onPress={() => setEnding(true)} />}>
      <Panel>
        <Row style={{ justifyContent: 'space-between' }}><Pill text={x('On duty', 'රාජකාරියේ', 'பணியில்')} /><T f="I7" s={12} color="#fff">{x('ROUTE', 'මාර්ගය', 'பாதை')} {route!.code}</T></Row>
        <T f="I6" s={13} color="#d6eadf">{d.next ? `${x('Next stop', 'ඊළඟ නැවතුම', 'அடுத்த நிறுத்தம்')} · ${d.next.seq}` : x('Every stop is marked', 'ඔක්කොම ඉවරයි', 'அனைத்தும் முடிந்தது')}</T><T f="M7" s={28} color="#fff">{d.next?.name ?? x('Go to drop-off', 'බර කිරන්න යන්න', 'எடை பதிவுக்குச் செல்')}</T><T s={14} color="#d6eadf">{route!.area}{d.waste ? ` · ${t(d.waste)}` : ''}</T>
        <Row style={{ justifyContent: 'space-between' }}><T f="I6" color="#fff">{x(`${done} of ${total} stops complete`, `නැවතුම් ${total}න් ${done}ක් ඉවරයි`, `${total} இல் ${done} முடிந்தது`)}</T><T s={12} color="#d6eadf">{x(`${d.left} left`, `${d.left} ඉතිරියි`, `${d.left} மீதம்`)}</T></Row>
        <View accessible accessibilityLabel={`${done} / ${total}`} style={{ height: 7, borderRadius: 4, backgroundColor: '#236447', overflow: 'hidden' }}><View style={{ width: `${total ? (done / total) * 100 : 0}%`, height: 7, borderRadius: 4, backgroundColor: '#5ee69a' }} /></View>
      </Panel>
      {d.next && <B icon={CircleCheck} title={x('Mark this stop', 'මේ නැවතුම සලකුණු කරන්න', 'நிறுத்தத்தைக் குறி')} onPress={() => router.push({ pathname: '/stop/[id]', params: { id: d.next!.id } })} />}
      <Row><B kind="plain" h={48} s={15} icon={MapIcon} style={{ flex: 1, paddingHorizontal: 6 }} title={x('View map', 'සිතියම', 'வரைபடம்')} onPress={() => router.push('/map')} /><B kind="plain" h={48} s={15} icon={TriangleAlert} style={{ flex: 1, paddingHorizontal: 6 }} title={x('Report a delay', 'ප්‍රමාදයක්', 'தாமதம்')} onPress={() => router.push('/report')} /></Row>
      <Row style={{ alignItems: 'stretch' }}>{tile(gps[g.state][1], x('GPS signal', 'GPS සිග්නල්', 'GPS சிக்னல்'), gps[g.state][0], bad, bad ? () => router.push('/lost') : undefined)}{tile(weak ? BatteryLow : BatteryMedium, x('Battery', 'බැටරිය', 'பேட்டரி'), b.level == null ? '–' : `${b.level}%`, weak && !b.charging, weak ? () => router.push('/battery') : undefined)}</Row>
      {delayed && <Card pad={14}><Row><Clock size={20} color={c.amber} /><View style={{ flex: 1 }}><T f="I7" color={c.amber}>{t(d.trip!.delay_reason ?? 'other')}</T><T s={12} color={c.muted}>{x('Residents see a delay until', 'පදිංචිකරුවන්ට ප්‍රමාදය පේන්නේ', 'தாமதம் காட்டப்படுவது')} {clock(d.trip!.delay_until!)}</T></View><Link title={x('Moving again', 'ආයෙ යනවා', 'மீண்டும் நகர்கிறது')} onPress={() => act('move', async () => { const { error } = await db.rpc('clear_delay'); if (error) throw error; await d.reload() })} /></Row></Card>}
      <T s={12} color={c.muted}>{x('Use controls only when the truck is stopped.', 'ට්‍රක් එක නවත්තලා විතරක් පාවිච්චි කරන්න.', 'வண்டி நின்ற பின் மட்டும் பயன்படுத்தவும்.')}</T>
      <Sheet open={ending} close={closeEnd} icon={Flag} tone="red" title={x('End shift?', 'වැඩ අවසන් කරනවද?', 'பணியை முடிக்கலாமா?')} sub={x('Live tracking stops for residents', 'සජීවී පෙන්වීම නවතිනවා', 'நேரலைக் கண்காணிப்பு நிற்கும்')}>
        <View><Line first k={x('Stops done', 'ඉවර නැවතුම්', 'முடிந்த நிறுத்தங்கள்')}>{d.left ? <Chip tone="amber" text={`${done} / ${total}`} /> : <Chip text={x('Complete', 'සම්පූර්ණයි', 'முழுமை')} />}</Line><Line k={x('Time on duty', 'වැඩ කළ කාලය', 'பணி நேரம்')} v={span(Date.now() - new Date(d.trip!.started_at).getTime())} /><Line k={x('Issues reported', 'දැන්වූ ගැටලු', 'பிரச்சினைகள்')} v={String(d.trip!.incidents)} />{d.waiting > 0 && <Line k={x('Waiting to send', 'යවන්න තියෙන', 'அனுப்ப வேண்டியவை')} v={String(d.waiting)} />}</View>
        {d.left > 0 && <><Note tone="amber" icon={TriangleAlert} title={x(`${d.left} stops not marked yet`, `නැවතුම් ${d.left}ක් තාම සලකුණු කරලා නෑ`, `${d.left} நிறுத்தங்கள் குறிக்கப்படவில்லை`)} text={x('Finish all stops first, or choose a reason to end early.', 'හැකි නම් සියලුම නැවතුම් සලකුණු කරන්න, නැත්නම් කලින් නවත්වන හේතුව තෝරන්න.', 'அனைத்து நிறுத்தங்களையும் முடிக்கவும் அல்லது முன்னதாக முடிக்கும் காரணத்தைத் தேர்ந்தெடுக்கவும்.')} /><Pills<Incident> items={[['breakdown', x('Breakdown', 'ට්‍රක් දෝෂයක්', 'பழுது')], ['weather', x('Bad weather', 'අයහපත් කාලගුණය', 'மோசமான வானிலை')], ['roadblock', x('Road blocked', 'පාර අවහිරයි', 'பாதை தடை')], ['other', x('Truck full / other', 'ට්‍රක් එක පිරුණා / වෙනත්', 'வண்டி நிரம்பியது / பிற')]].map(([id, label]) => ({ id: id as Incident, label }))} value={why} set={setWhy} /></>}
        <Note tone="blue" icon={Building2} title={x('Next: drop-off verification', 'ඊළඟට: බර කිරීම', 'அடுத்து: எடை பதிவு')} text={x(`Weigh the load at ${council.station ?? 'the transfer station'}.`, `${council.station ?? 'මධ්‍යස්ථානයේ'} බර කිරන්න.`, `${council.station ?? 'நிலையத்தில்'} எடை பதியவும்.`)} />
        <B kind="red" icon={Flag} disabled={d.left > 0 && !why} title={d.left > 0 ? x('End early & go to drop-off', 'කලින් අවසන් කර බර කිරන්න', 'முன்னதாக முடித்து எடை பதிய') : x('Continue to drop-off', 'බර කිරන්න යන්න', 'எடை பதிவுக்குச் செல்')} busy={busy === 'end'} onPress={end} /><B kind="plain" title={x('Keep working', 'දිගටම වැඩ', 'பணியைத் தொடர்')} onPress={closeEnd} />
      </Sheet>
    </Screen>
  )
}

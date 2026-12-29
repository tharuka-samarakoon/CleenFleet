import { clock, must } from '@cleenfleet/shared'
import { art, Card, db, Line, Link, Map, Note, Row, Screen, Sheet, T, useAct, useApp } from '@cleenfleet/ui'
import { router, useLocalSearchParams } from 'expo-router'
import { ArrowRight, BatteryLow, BatteryMedium, Building2, CircleCheck, Clock, Flag, LocateFixed, LocateOff, Map as MapIcon, Navigation, Scale, TriangleAlert, type LucideIcon } from 'lucide-react-native'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Image, View } from 'react-native'
import { useDriver } from './data'
import { areaOf, B, Chip, Initials, LogoBar, span, spanShort, Strips } from './parts'

const Panel = ({ children }: { children: ReactNode }) => <View style={{ borderRadius: 16, borderWidth: 1, borderColor: '#1e6848', backgroundColor: '#10472f', padding: 16, gap: 8 }}>{children}</View>
const Pill = ({ text }: { text: string }) => <View style={{ borderRadius: 99, backgroundColor: '#236447', paddingHorizontal: 10, paddingVertical: 5 }}><T f="I6" s={12} color="#fff">{text.toUpperCase()}</T></View>

export function Dashboard() { return useDriver().active ? <OnDuty /> : <OffDutyHome /> }

/** Before the shift: today's work and one main button. */
function OffDutyHome() {
  const { x, c, t } = useApp(), d = useDriver(), { me, driver, truck, route, slot } = d.w!, { ready } = useLocalSearchParams<{ ready?: string }>(), [busy, act] = useAct(), open = ready === '1'
  const shut = () => router.setParams({ ready: '' })
  const start = () => act('start', async () => { const p = d.plan; await must(db.rpc('start_trip', { p_waste: d.waste, p_crew: p.crew ?? d.w!.crew.map((m) => m.full_name), p_checks: p.checks, p_photo: p.photo })); shut(); await d.reload() })
  // The shift has ended but the load is not weighed yet.
  const drop = d.trip?.dropoff_status === 'none'
  const dock = d.finished && !drop ? <B kind="line" after={ArrowRight} title={x('View shift summary', 'අද වැඩ සාරාංශය', 'பணிச் சுருக்கம்')} onPress={() => router.push('/finished')} />
    : drop ? <><B icon={Scale} title={x('Continue to drop-off', 'බර කිරන්න යන්න', 'எடை பதிவுக்குச் செல்')} onPress={() => router.push('/dropoff')} />{d.left > 0 && <B kind="plain" title={x('Continue the route', 'ගමන දිගටම යන්න', 'பாதையைத் தொடர்')} onPress={() => router.setParams({ ready: '1' })} />}</>
      : <B after={ArrowRight} title={x('Start shift', 'වැඩ අරඹන්න', 'பணியைத் தொடங்கு')} onPress={() => router.push('/crew')} />
  return (
    <Screen tab="home" head={<LogoBar />} strip={<Strips />} dock={dock}>
      <Panel>
        <Row style={{ justifyContent: 'space-between' }}><Pill text={x("Today's route", 'අද මාර්ගය', 'இன்றைய பாதை')} /><T f="I7" color="#fff">{slot ? spanShort(slot.start_time, slot.end_time) : x('Rest day', 'නිවාඩු දවසක්', 'ஓய்வு நாள்')}</T></Row>
        <T f="M7" s={30} color="#fff">{x('Route', 'මාර්ගය', 'பாதை')} {route!.code}</T><T s={15} color="#d6eadf">{areaOf(route)}</T><T s={12} color="#d6eadf" numberOfLines={1}>{d.stops.length} {x('stops', 'නැවතුම්', 'நிறுத்தங்கள்')} · {d.stops.filter((_, i) => i % 3 === 0).map((s) => s.name).join(', ')}</T>
        <View style={{ height: 111, borderRadius: 12, overflow: 'hidden' }}><Map style={{ flex: 1 }} stops={d.stops} /></View>
      </Panel>
      {drop && <Note tone="amber" icon={Scale} title={x('Drop-off not recorded yet', 'බර තාම දාලා නෑ', 'எடை இன்னும் பதிவாகவில்லை')} text={d.left ? x(`${d.left} stops are left. Continue the route or weigh the load.`, `නැවතුම් ${d.left}ක් ඉතිරියි. දිගටම යන්න, නැත්නම් බර කිරන්න.`, `${d.left} நிறுத்தங்கள் மீதம். தொடரவும் அல்லது எடை பதியவும்.`) : x('Weigh the load to finish the shift.', 'වැඩ ඉවර කරන්න බර කිරන්න.', 'பணியை முடிக்க எடை பதியவும்.')} />}
      <Card style={{ gap: 12 }}>
        <Row><Initials name={me.full_name} size={34} /><View style={{ flex: 1 }}><T f="M7" s={16}>{me.full_name}</T><T s={12} color={c.muted}>{driver.code} · {d.w!.check?.status === 'passed' ? x('Verified driver', 'තහවුරු රියදුරු', 'சரிபார்க்கப்பட்ட ஓட்டுநர்') : x('Driver', 'රියදුරු', 'ஓட்டுநர்')}</T></View></Row>
        <Row><Image source={art.truck} style={{ width: 72, height: 52, borderRadius: 8 }} /><View style={{ flex: 1 }}><T f="M7">{x('Truck', 'ට්‍රක්', 'வண்டி')} {truck!.code}</T><T s={12} color={c.muted}>{truck!.model} · {truck!.plate}</T></View></Row>
      </Card>
      <Card pad={13}><Row><View style={{ flex: 1 }}><T s={12} color={c.muted}>{x('Collection type', 'කසළ වර්ගය', 'கழிவு வகை')}</T><T f="M7" s={16}>{d.waste ? t(d.waste) : '–'}</T></View>{!d.trip && <Link s={14} title={x('Change', 'වෙනස් කරන්න', 'மாற்று')} style={{ padding: 8 }} onPress={() => router.push('/waste')} />}</Row></Card>
      <Row><B kind="plain" h={48} s={15} style={{ flex: 1, paddingHorizontal: 6 }} title={x('Duty schedule', 'වැඩ දින', 'பணி அட்டவணை')} onPress={() => router.push('/duty')} /><B kind="plain" h={48} s={15} style={{ flex: 1, paddingHorizontal: 6 }} title={x('Truck details', 'ට්‍රක් විස්තර', 'வண்டி விவரம்')} onPress={() => router.push('/truck')} /></Row>
      <Sheet open={open} close={shut} icon={Flag} title={x('Ready to start shift?', 'වැඩ අරඹමුද?', 'பணியைத் தொடங்கலாமா?')} sub={`${x('Route', 'මාර්ගය', 'பாதை')} ${route!.code} · ${truck!.code}`}>
        <View><Line first k={x('Route', 'මාර්ගය', 'பாதை')} v={`${route!.code} · ${route!.area}`} /><Line k={x('Collection stops', 'නැවතුම්', 'நிறுத்தங்கள்')} v={x(`${d.left} stops`, `නැවතුම් ${d.left}`, `${d.left}`)} /><Line k={x('Total distance', 'දුර', 'மொத்த தூரம்')} v={`${d.km.toFixed(1)} km`} /><Line k={x('Waste type', 'කසළ වර්ගය', 'கழிவு வகை')} v={d.waste ? t(d.waste) : '–'} /></View>
        <B icon={Navigation} title={x('Go live & begin route', 'සජීවීව ගමන අරඹන්න', 'நேரலையில் தொடங்கு')} busy={busy === 'start'} onPress={start} /><B kind="plain" title={x('Back', 'ආපසු', 'பின்')} onPress={shut} />
      </Sheet>
    </Screen>
  )
}

/** During the shift: the next stop, and Mark this stop as the main button. */
function OnDuty() {
  const { x, c, t } = useApp(), d = useDriver(), { route, council } = d.w!, [busy, act] = useAct(), [ending, setEnding] = useState(false), total = d.stops.length, done = total - d.left, g = d.gps, b = d.battery
  const delayed = d.trip!.delay_until && new Date(d.trip!.delay_until) > new Date()
  const end = () => act('end', async () => { await d.flush(); const { error } = await db.rpc('end_trip'); if (error) throw error; setEnding(false); await d.reload(); router.push('/dropoff') })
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
      <Sheet open={ending} close={() => setEnding(false)} icon={Flag} tone="red" title={x('End shift?', 'වැඩ අවසන් කරනවද?', 'பணியை முடிக்கலாமா?')} sub={x('Live tracking stops for residents', 'සජීවී පෙන්වීම නවතිනවා', 'நேரலைக் கண்காணிப்பு நிற்கும்')}>
        <View><Line first k={x('Stops done', 'ඉවර නැවතුම්', 'முடிந்த நிறுத்தங்கள்')}>{d.left ? <Chip tone="amber" text={`${done} / ${total}`} /> : <Chip text={x('Complete', 'සම්පූර්ණයි', 'முழுமை')} />}</Line><Line k={x('Time on duty', 'වැඩ කළ කාලය', 'பணி நேரம்')} v={span(Date.now() - new Date(d.trip!.started_at).getTime())} /><Line k={x('Issues reported', 'දැන්වූ ගැටලු', 'பிரச்சினைகள்')} v={String(d.trip!.incidents)} />{d.waiting > 0 && <Line k={x('Waiting to send', 'යවන්න තියෙන', 'அனுப்ப வேண்டியவை')} v={String(d.waiting)} />}</View>
        <Note tone="blue" icon={Building2} title={x('Next: drop-off verification', 'ඊළඟට: බර කිරීම', 'அடுத்து: எடை பதிவு')} text={x(`Weigh the load at ${council.station ?? 'the transfer station'}.`, `${council.station ?? 'මධ්‍යස්ථානයේ'} බර කිරන්න.`, `${council.station ?? 'நிலையத்தில்'} எடை பதியவும்.`)} />
        <B kind="red" icon={Flag} title={x('Continue to drop-off', 'බර කිරන්න යන්න', 'எடை பதிவுக்குச் செல்')} busy={busy === 'end'} onPress={end} /><B kind="plain" title={x('Keep working', 'දිගටම වැඩ', 'பணியைத் தொடர்')} onPress={() => setEnding(false)} />
      </Sheet>
    </Screen>
  )
}

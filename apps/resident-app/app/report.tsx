import AsyncStorage from '@react-native-async-storage/async-storage'
import { clock, must } from '@cleenfleet/shared'
import type { ComplaintType, Point, Waste } from '@cleenfleet/types'
import { Btn, Card, db, Dot, Draw, Field, getPhoto, Head, Label, Line, Link, Map, Pick, Pills, Place, Row, Screen, sendPhoto, T, Tag, toast, useAct, useApp, useLive } from '@cleenfleet/ui'
import type { Drawing } from '@cleenfleet/ui/src/drawings'
import { router, useLocalSearchParams } from 'expo-router'
import { ArrowRight, CalendarDays, Camera, Check, CircleHelp, Clock, Ellipsis, Flag, Images, MapPin, Plus, RefreshCw, Save, Trash2, TriangleAlert } from 'lucide-react-native'
import { useEffect, useState } from 'react'
import { Image, Pressable, View } from 'react-native'
import { goBack } from '../lib/auth'
import { useResident } from '../lib/data'
import { dayMonth } from '../lib/dates'
import { Branded } from '../lib/Done'
import { issueName, waste as looks, wasteName, WASTES } from '../lib/looks'
import { areaText, useWhen } from '../lib/parts'

interface Form { type: ComplaintType; other: string; waste: Waste | null; day: string; note: string; photos: string[]; address: string; pin: Point; at: string }
const TYPES: [ComplaintType, Drawing | null][] = [['missed', 'missed'], ['overflow', 'overflow'], ['dumping', 'dumping'], ['other', null]]
type View_ = 'form' | 'proof' | 'photo' | 'place' | 'failed' | 'sent'

export default function Report() {
  const p = useLocalSearchParams<{ type?: ComplaintType }>(), { x, c, lang } = useApp(), { home, userId, me, reports } = useResident(), h = home.data!, when = useWhen(), [busy, act] = useAct()
  const options = useLive<{ day: string; waste: Waste }[]>(`report-options.${userId}.${h.stop.id}`,
    () => must(db.rpc('report_options')), [{ table: 'complaints', filter: `resident_id=eq.${userId}` }])
  const pickups = options.data ?? []
  const blank = (): Form => ({ type: p.type ?? 'missed', other: '', waste: null, day: '', note: '', photos: [], address: h.home.address, pin: { lat: h.home.lat, lng: h.home.lng }, at: '' })
  const [f, setF] = useState<Form>(blank), [view, setView] = useState<View_>('form'), [photo, setPhoto] = useState<string | null>(null), [pin, setPin] = useState(f.pin), [ticket, setTicket] = useState<{ id: string; code: string } | null>(null), [why, setWhy] = useState(''), put = (v: Partial<Form>) => setF({ ...f, ...v })
  // Never load the legacy, unowned draft into a signed-in account.
  const draftKey = `cf.draft.${userId}`
  useEffect(() => {
    let mounted = true
    AsyncStorage.getItem(draftKey).then((v) => {
      if (!v || !mounted) return
      const saved: Form = JSON.parse(v)
      setF(saved)
      setPin(saved.pin)
      setView('failed')
    }).catch(() => {})
    return () => { mounted = false }
  }, [draftKey])
  const sub = { council: h.council.name, first: me.data?.full_name.split(' ')[0] ?? '' }, sentTo = x(`Your report will be sent to the ${sub.council} supervisor.`, `පැමිණිල්ල යන්නේ ${sub.council} අධීක්ෂකට.`, `உங்கள் புகார் ${sub.council} மேற்பார்வையாளருக்கு அனுப்பப்படும்.`)
  const area = <Place text={areaText(h)} />, help = <Link s={13} icon={CircleHelp} title={x('Help', 'උදව්', 'உதவி')} onPress={() => router.push('/help')} />

  const pick = (from: 'camera' | 'gallery') => act('photo', async () => { const uri = await getPhoto(from); if (uri) { setPhoto(uri); setView('photo') } })
  const chosen = pickups.find(o => o.day === f.day && o.waste === f.waste)
  const ready = f.type === 'missed' ? !!chosen : f.type === 'other' ? !!f.other.trim() : !!f.waste
  const send = () => act('send', async () => {
    if (!ready) { setView('form'); return }
    try {
      const paths: string[] = []
      for (const uri of f.photos) paths.push(await sendPhoto(userId, uri))
      const row = await must<{ id: string; code: string }>(db.from('complaints').insert({ type: f.type, other: f.type === 'other' ? f.other.trim() : null, waste: f.waste, pickup_date: f.type === 'missed' ? f.day : null, note: f.note.trim() || null, photo_path: paths[0] ?? null, more_photos: paths.slice(1), address: f.address, lat: f.pin.lat, lng: f.pin.lng }).select('id,code').single())
      await AsyncStorage.removeItem(draftKey); setTicket(row); setView('sent'); reports.reload()
    } catch (e) {
      const saved = { ...f, at: new Date().toISOString() }
      setF(saved); await AsyncStorage.setItem(draftKey, JSON.stringify(saved)).catch(() => {}); setWhy((e as Error).message); setView('failed')
    }
  })
  if (view === 'photo') return (
    <Branded title={x('Review report photo', 'ඡායාරූපය බලන්න', 'புகைப்படத்தைச் சரிபார்')}>
      <Card style={{ gap: 10 }}><Tag text={x('REPORT EVIDENCE', 'සාක්ෂිය', 'ஆதாரம்')} /><Image source={{ uri: photo! }} style={{ width: '100%', height: 220, borderRadius: 12 }} resizeMode="cover" accessibilityLabel={x('Your photo', 'ඔබේ ඡායාරූපය', 'உங்கள் புகைப்படம்')} /><T s={15} h={22} color={c.muted}>{x('Check that the waste is clearly visible before attaching this photo.', 'කසළ පැහැදිලිව පේනවද බලන්න.', 'கழிவு தெளிவாகத் தெரிகிறதா எனப் பார்க்கவும்.')}</T></Card>
      <Btn title={x('Use this photo', 'මේක දාන්න', 'இதைப் பயன்படுத்து')} onPress={() => { put({ photos: [...f.photos, photo!].slice(0, 3) }); setView('proof') }} /><Btn kind="plain" title={x('Back to Photo & Location', 'ආපහු', 'பின் செல்')} onPress={() => setView('proof')} />
    </Branded>
  )
  if (view === 'place') return (
    <Branded title={x('Confirm report location', 'තැන හරිද බලන්න', 'இடத்தை உறுதிசெய்')}>
      <Card pad={14}><T s={15} color={c.muted}>{x('Check that the pin marks the right place. Tap the map to move it.', 'ලකුණ හරි තැන තියෙනවද බලන්න. සිතියම ඔබලා වෙනස් කරන්න.', 'குறி சரியான இடத்தில் உள்ளதா? மாற்ற வரைபடத்தைத் தட்டவும்.')}</T></Card>
      <Card style={{ gap: 10 }}><Label color={c.accent}>{x('Report location', 'තැන', 'புகார் இடம்')}</Label><Map style={{ height: 230, borderRadius: 12, overflow: 'hidden' }} home={pin} onPick={setPin} /><Field icon={MapPin} accessibilityLabel={x('Address', 'ලිපිනය', 'முகவரி')} value={f.address} onChangeText={(address) => put({ address })} maxLength={120} box={{ backgroundColor: c.bg }} /></Card>
      <Btn title={x('Use this location', 'මේ තැන ගන්න', 'இந்த இடத்தைப் பயன்படுத்து')} disabled={!f.address.trim()} onPress={() => { put({ pin }); setView('proof') }} /><Btn kind="plain" title={x('Back to Photo & Location', 'ආපහු', 'பின் செல்')} onPress={() => { setPin(f.pin); setView('proof') }} />
    </Branded>
  )
  if (view === 'sent') return (
    <Screen tab="reports" gap={12} head={<Head center chevron title={x('Report Success', 'යැව්වා', 'அனுப்பப்பட்டது')} back={() => router.dismissTo('/reports')} />}>
      <View style={{ alignItems: 'center', gap: 8 }}><Draw name="sent" w={220} h={151} /><T f="M8" s={24}>{x('Report Submitted!', 'පැමිණිල්ල යැව්වා!', 'புகார் அனுப்பப்பட்டது!')}</T><T center color={c.muted}>{x(`Thank you, ${sub.first}! Your report has been sent to the ${sub.council} supervisor for quick action.`, `ස්තූතියි, ${sub.first}! ${sub.council} අධීක්ෂකට යැව්වා.`, `நன்றி, ${sub.first}! ${sub.council} மேற்பார்வையாளருக்கு அனுப்பப்பட்டது.`)}</T></View>
      <Card><View style={{ alignSelf: 'center', marginBottom: 6 }}><Tag s={13} text={`${x('Ticket ID', 'අංකය', 'எண்')}: #${ticket!.code}`} /></View><Line first k={x('Issue Type', 'ප්‍රශ්නය', 'வகை')} v={f.type === 'other' ? f.other : issueName(x, f.type)} icon={Trash2} /><Line k={x('Location', 'තැන', 'இடம்')} v={f.address} icon={MapPin} /><Line k={x('Estimated Response', 'පිළිතුරක් එන්නේ', 'பதில் வரும் நேரம்')} v={x(`Within ${h.council.sla_hours} Hours`, `පැය ${h.council.sla_hours}ක් ඇතුළත`, `${h.council.sla_hours} மணிநேரத்தில்`)} icon={Clock} /></Card>
      <Btn title={x('Track Report Status', 'තත්ත්වය බලන්න', 'நிலையைக் கண்காணி')} onPress={() => router.replace({ pathname: '/complaint/[id]', params: { id: ticket!.id } })} /><Btn kind="line" title={x('Back to Home', 'මුල් පිටුවට', 'முகப்புக்கு')} onPress={() => router.dismissTo('/')} />
    </Screen>
  )
  if (view === 'failed') return (
    <Screen tab="reports" head={<Head title={x('Report an Issue', 'පැමිණිල්ලක් කරන්න', 'புகார் அளி')} chip={area} back={() => goBack('/')} />}>
      <Card style={{ alignItems: 'center', gap: 9, borderColor: '#f87171' }}><Dot icon={TriangleAlert} tone="red" size={64} w={28} /><T f="M8" s={20}>{x('Report not sent', 'පැමිණිල්ල ගියේ නෑ', 'புகார் அனுப்பப்படவில்லை')}</T><T center h={20} color={c.muted}>{x("Don't worry — your report is saved as a draft on this phone.", 'බය වෙන්න එපා. දුරකථනයේ කෙටුම්පතක් විදියට තියෙනවා.', 'கவலை வேண்டாம் — புகார் இந்த ஃபோனில் வரைவாகச் சேமிக்கப்பட்டது.')}</T>{why !== '' && <View><Tag tone="red" icon={TriangleAlert} text={/network|fetch/i.test(why) ? x('No connection', 'සම්බන්ධතාව නෑ', 'இணைப்பு இல்லை') : why} /></View>}</Card>
      <Card style={{ gap: 9 }}><Label>{x('Saved draft', 'කෙටුම්පත', 'சேமித்த வரைவு')}</Label>{([[Flag, `${f.type === 'other' ? f.other : issueName(x, f.type)}${f.waste && f.type !== 'other' ? ' • ' + wasteName(x, f.waste, true) : ''}`], [MapPin, f.address], [Camera, x(`${f.photos.length} photo${f.photos.length === 1 ? '' : 's'} attached`, `ඡායාරූප ${f.photos.length}`, `${f.photos.length} புகைப்படம்`)], ...(f.at ? [[Clock, `${x('Saved', 'සුරැකුවේ', 'சேமித்தது')} ${when(new Date(f.at)).toLowerCase()}, ${clock(f.at)}`]] : [])] as [typeof Flag, string][]).map(([Icon, text]) => <Row key={text} gap={10}><Icon size={17} color={c.accent} /><T f="I5" style={{ flex: 1 }}>{text}</T></Row>)}</Card>
      <Btn icon={RefreshCw} title={x('Retry Upload', 'ආයෙ යවන්න', 'மீண்டும் அனுப்பு')} busy={busy === 'send'} onPress={send} /><Btn kind="line" icon={Save} title={x('Keep as Draft', 'කෙටුම්පතක් විදියට තියන්න', 'வரைவாக வை')} onPress={() => { toast(x('Draft kept on this phone', 'කෙටුම්පත තියාගත්තා', 'வரைவு சேமிக்கப்பட்டது')); router.dismissTo('/reports') }} />
      <Row gap={24} style={{ justifyContent: 'center', paddingVertical: 6 }}><Link title={x('Edit', 'වෙනස් කරන්න', 'திருத்து')} onPress={() => setView('form')} /><Link color={c.red} title={x('Delete draft', 'කෙටුම්පත මකන්න', 'வரைவை நீக்கு')} onPress={async () => { await AsyncStorage.removeItem(draftKey); setF(blank()); setView('form') }} /></Row>
    </Screen>
  )
  if (view === 'proof') return (
    <Screen tab="reports" refresh={view} head={<Head title={x('Photo & Location', 'ඡායාරූපය සහ තැන', 'புகைப்படம், இடம்')} chip={area} back={() => setView('form')} right={help} />} dock={<><Btn h={56} title={x('Submit Report', 'පැමිණිල්ල යවන්න', 'புகாரை அனுப்பு')} busy={busy === 'send'} onPress={send} /><T s={12} center color={c.muted}>{sentTo}</T></>}>
      <Card pad={10} style={{ alignSelf: 'center', borderRadius: 99, paddingHorizontal: 20, alignItems: 'center', gap: 6 }}><T s={13}><T f="I7" s={13}>{x('Step 2 of 2:', 'පියවර 2 / 2:', 'படி 2 / 2:')}</T> {x('Evidence & Location', 'සාක්ෂි සහ තැන', 'ஆதாரம், இடம்')}</T><Row gap={6}>{[0, 1].map((i) => <View key={i} style={{ width: 90, height: 5, borderRadius: 3, backgroundColor: c.accent }} />)}</Row></Card>
      <Card style={{ gap: 10 }}><View><T f="M8" s={16}>{x('Photo Evidence', 'ඡායාරූප', 'புகைப்பட ஆதாரம்')}</T><T s={13} color={c.muted}>{x('(Add up to 3 photos)', '(3ක් දක්වා දාන්න පුළුවන්)', '(3 புகைப்படங்கள் வரை)')}</T></View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{f.photos.map((uri) => <View key={uri} style={{ width: 104, height: 104 }}><Image source={{ uri }} style={{ width: 104, height: 104, borderRadius: 12 }} accessibilityLabel={x('Attached photo', 'ඡායාරූපය', 'புகைப்படம்')} /><View style={{ position: 'absolute', left: 6, bottom: 6, borderRadius: 99, backgroundColor: '#14532d', paddingHorizontal: 7, paddingVertical: 1 }}><T f="I7" s={11} color="#fff">✓ {x('Selected', 'තේරුවා', 'தேர்ந்தது')}</T></View><Pressable accessibilityRole="button" accessibilityLabel={x('Remove photo', 'අයින් කරන්න', 'நீக்கு')} hitSlop={8} onPress={() => put({ photos: f.photos.filter((y) => y !== uri) })} style={{ position: 'absolute', top: 5, right: 5, width: 30, height: 30, borderRadius: 15, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}><Trash2 size={15} color="#0f172a" /></Pressable></View>)}
          {f.photos.length < 3 && <View style={{ flex: 1, minWidth: 190, gap: 8 }}>{([['camera', Camera, x('Take Photo', 'ඡායාරූපයක් ගන්න', 'படம் எடு')], ['gallery', Images, x('Choose from Gallery', 'ගැලරියෙන් තෝරන්න', 'கேலரியில் தேர்வு')]] as const).map(([k, Icon, label]) => <Pressable key={k} accessibilityRole="button" onPress={() => pick(k)} disabled={busy === 'photo'} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48, borderRadius: 12, borderWidth: 1.5, borderStyle: 'dashed', borderColor: c.mint, backgroundColor: c.bg, paddingHorizontal: 12 }}><Icon size={18} color={c.accent} /><T f="I6" s={13} style={{ flex: 1 }}>{label}</T><Plus size={15} color={c.muted} /></Pressable>)}</View>}</View></Card>
      <Card style={{ gap: 10 }}><T f="M8" s={16}>{x('Confirm Street Location', 'තැන හරිද?', 'தெரு இடத்தை உறுதிசெய்')}</T>
        <Row style={{ borderRadius: 12, borderWidth: 1, borderColor: c.line, backgroundColor: c.bg, padding: 11 }}><MapPin size={19} color={c.accent} /><View style={{ flex: 1 }}><T f="I7">{f.address}</T><T s={13} color={c.muted}>{h.route.zone || h.route.area}, {h.council.district}</T></View></Row>
        <View pointerEvents="none"><Map key={`${f.pin.lat},${f.pin.lng}`} style={{ height: 150, borderRadius: 12, overflow: 'hidden' }} home={f.pin} /></View><Link style={{ alignSelf: 'center', paddingVertical: 4 }} icon={MapPin} title={x('Review location on map', 'සිතියමේ තැන බලන්න', 'வரைபடத்தில் பார்')} onPress={() => { setPin(f.pin); setView('place') }} /></Card>
    </Screen>
  )

  return (
    <Screen tab="reports" refresh={view} head={<Head title={x('Report an Issue', 'පැමිණිල්ලක් කරන්න', 'புகார் அளி')} chip={area} back={() => goBack('/')} right={help} />} dock={<><Btn h={56} title={x('Next: Add Photo & Location', 'ඊළඟට: ඡායාරූපය සහ තැන', 'அடுத்து: புகைப்படம், இடம்')} after={ArrowRight} disabled={!ready} onPress={() => setView('proof')} /><T s={12} center color={c.muted}>{sentTo}</T></>}>
      <T f="I7">{x('Select Issue Type', 'මොකක්ද ප්‍රශ්නය?', 'பிரச்சினை வகை')}</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{TYPES.map(([k, d]) => { const on = f.type === k, fg = on ? c.onBrand : c.ink; return <Pressable key={k} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={issueName(x, k)} onPress={() => !on && put({ type: k, day: '', waste: null, other: '' })} style={{ flexBasis: k === 'other' ? '100%' : '30%', flexGrow: 1, minHeight: k === 'other' ? 50 : 106, flexDirection: k === 'other' ? 'row' : 'column', borderRadius: 14, borderWidth: 1, borderColor: on ? c.brand : c.line, backgroundColor: on ? c.brand : c.card, alignItems: 'center', justifyContent: 'center', gap: 7, padding: 8 }}>{d ? <Draw name={d} w={36} tint={fg} /> : <Ellipsis size={22} color={fg} />}<T f="I6" s={13} h={17} center color={fg}>{issueName(x, k)}</T>{on && <View style={{ position: 'absolute', top: 7, right: 8 }}><Check size={15} strokeWidth={3} color={fg} /></View>}</Pressable> })}</View>
      {f.type === 'other' && <Field placeholder={x('What is the problem?', 'ප්‍රශ්නය මොකක්ද?', 'பிரச்சினை என்ன?')} accessibilityLabel={x('What is the problem?', 'ප්‍රශ්නය මොකක්ද?', 'பிரச்சினை என்ன?')} value={f.other} onChangeText={(other) => put({ other })} maxLength={80} />}
      {f.type === 'missed' && (pickups.length ? <>
        <Pick label={x('Pickup Date', 'ගන්න තිබුණ දවස', 'சேகரிப்பு நாள்')} icon={CalendarDays}
          items={pickups.map(o => ({ id: o.day, label: dayMonth(lang, new Date(o.day + 'T12:00:00'), true), sub: wasteName(x, o.waste) }))}
          value={chosen?.day ?? null} set={day => put({ day, waste: pickups.find(o => o.day === day)!.waste })} />
        {chosen && <Line k={x('Waste category', 'කසළ වර්ගය', 'கழிவு வகை')} v={wasteName(x, chosen.waste)} icon={Trash2} />}
      </> : <Card><T>{options.error ? x('Unable to load pickups', 'එකතු කිරීම් ලබාගන්න බැහැ', 'தகவலைப் பெற முடியவில்லை') : options.data
        ? x('No unreported missed pickups in the last 14 days.', 'පසුගිය දින 14 තුළ වාර්තා කිරීමට අතපසු වූ එකතු කිරීම් නැහැ.', 'கடந்த 14 நாட்களில் புகாரளிக்கத் தவறிய சேகரிப்புகள் இல்லை.')
        : x('Checking pickups…', 'පරීක්ෂා කරනවා…', 'சரிபார்க்கப்படுகிறது…')}</T>
        <Link title={x('Refresh', 'නැවත බලන්න', 'புதுப்பி')} onPress={() => options.reload()} /></Card>)}
      {(f.type === 'overflow' || f.type === 'dumping') && <>
      <T f="I7" style={{ marginTop: 4 }}>{x('Affected Waste Category', 'කසළ වර්ගය', 'கழிவு வகை')}</T>
      <Pills items={WASTES.map((id) => ({ id, label: wasteName(x, id, true), icon: looks[id].icon }))} value={f.waste} set={(w) => put({ waste: w })} />
      </>}
      <T f="I7" style={{ marginTop: 4 }}>{x('Issue Description', 'විස්තරය', 'விவரம்')}</T><Field multiline accessibilityLabel={x('Issue Description', 'විස්තරය', 'விவரம்')} placeholder={x('Tell us what happened (optional)', 'මොකද වුණේ? (අවශ්‍ය නම්)', 'என்ன நடந்தது? (விருப்பம்)')} value={f.note} onChangeText={(note) => put({ note })} maxLength={500} style={{ minHeight: 84 }} />
    </Screen>
  )
}

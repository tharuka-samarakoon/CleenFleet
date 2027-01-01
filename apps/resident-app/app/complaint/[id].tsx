import { clock, must } from '@cleenfleet/shared'
import type { Complaint } from '@cleenfleet/types'
import { Btn, Card, db, Dot, Head, Label, Link, Loading, Note, Pills, Row, Screen, T, Tag, usePhoto, toast, useAct, useApp, useLive } from '@cleenfleet/ui'
import { router, useLocalSearchParams } from 'expo-router'
import { Check, CircleCheck, Clock, Headset, MapPin, MessageSquareText, RefreshCw, Send, Star, Trash2, Truck, UserCheck, X } from 'lucide-react-native'
import { useState } from 'react'
import { Image, Pressable, View } from 'react-native'
import { goBack } from '../../lib/auth'
import { useResident } from '../../lib/data'
import { dayMonth, spanText } from '../../lib/dates'
import { Branded, DoneCard } from '../../lib/Done'
import { issueName, issueState, wasteName } from '../../lib/looks'
import { useWhen } from '../../lib/parts'

const Photo = ({ path, size, label }: { path: string; size?: number; label: string }) => { const uri = usePhoto(path), { c } = useApp(); return uri ? <Image source={{ uri }} style={size ? { width: size, height: size, borderRadius: 12 } : { width: '100%', height: 190, borderRadius: 12 }} accessibilityLabel={label} /> : <View style={{ width: size ?? '100%', height: size ?? 190, borderRadius: 12, backgroundColor: c.soft }} /> }
export default function ComplaintPage() {
  const { id } = useLocalSearchParams<{ id: string }>(), { x, c, lang } = useApp(), { home, reports } = useResident(), when = useWhen(), [busy, act] = useAct(), [stars, setStars] = useState(0), [tags, setTags] = useState<string[]>([]), [thanks, setThanks] = useState(false)
  const { data: r, reload } = useLive<Complaint>(`complaint.${id}`, () => must(db.from('complaints').select('*').eq('id', id).single()), [{ table: 'complaints', filter: `id=eq.${id}` }])
  if (!r) return <Loading />
  const back = () => goBack('/reports'), title = `${x('Report', 'පැමිණිල්ල', 'புகார்')} #${r.code}`, [state, tone] = issueState(x, r.status), stamp = (t: string | null) => (t ? `${dayMonth(lang, t)}, ${clock(t)}` : ''), at = (t: string) => new Date(t).toTimeString().slice(0, 8)
  const answer = (fixed: boolean) => act(fixed ? 'ok' : 'no', async () => { if (r.confirmed || (fixed && !stars)) return; await must(db.rpc('confirm_complaint', { p_id: r.id, p_fixed: fixed, p_stars: fixed ? stars : null, p_tags: fixed ? tags : [] })); reports.reload(); if (fixed) setThanks(true); else { await reload(); toast(x('Report reopened', 'ආයෙ ඇරියා', 'மீண்டும் திறக்கப்பட்டது'), undefined, x('The council has been told.', 'සභාවට දැනුම් දුන්නා.', 'சபைக்குத் தெரிவிக்கப்பட்டது.')) } })
  if (thanks) return <Branded title={x('Feedback submitted', 'අදහස යැව්වා', 'கருத்து அனுப்பப்பட்டது')}><DoneCard tag={x('FEEDBACK RECEIVED', 'ලැබුණා', 'பெறப்பட்டது')} title={x('Thanks for your feedback', 'අදහසට ස්තූතියි', 'கருத்துக்கு நன்றி')} text={x('The council can review your feedback about this collection.', 'සභාවට ඔබේ අදහස බලන්න පුළුවන්.', 'சபை உங்கள் கருத்தைப் பார்க்கும்.')} /><Btn title={x('Back to My Reports', 'මගේ පැමිණිලි වලට', 'என் புகார்களுக்கு')} onPress={() => router.dismissTo('/reports')} /><Btn kind="plain" title={x('Back to Home', 'මුල් පිටුවට', 'முகப்புக்கு')} onPress={() => router.dismissTo('/')} /></Branded>

  if (r.status === 'resolved') {
    const words = ['', x('Poor', 'දුර්වලයි', 'மோசம்'), x('Fair', 'මදි', 'சுமார்'), x('Okay', 'හොඳයි', 'பரவாயில்லை'), x('Good', 'හොඳයි', 'நன்று'), x('Excellent', 'ඉතා හොඳයි', 'மிக நன்று')]
    const TAGS = { 'On time': x('On time', 'වෙලාවට', 'சரியான நேரம்'), 'Polite crew': x('Polite crew', 'ආචාරශීලී කණ්ඩායම', 'பண்பான குழு'), 'Clean pickup': x('Clean pickup', 'පිරිසිදුව ගත්තා', 'சுத்தமாக எடுத்தது') }, given = r.confirmed ? r.stars ?? 0 : stars
    return (
      <Screen tab="reports" head={<Head title={title} chip={<Tag icon={CircleCheck} text={`${x('Resolved', 'විසඳුවා', 'தீர்ந்தது')} • ${stamp(r.resolved_at)}`} />} back={back} />}>
        <Card><View style={{ flexDirection: 'row', gap: 12 }}><View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: '#15803d', alignItems: 'center', justifyContent: 'center' }}><Check size={22} strokeWidth={3} color="#fff" /></View><View style={{ flex: 1, gap: 3 }}><T f="M8" s={18}>{x('Your issue is resolved', 'ප්‍රශ්නය විසඳුවා', 'பிரச்சினை தீர்ந்தது')}</T><T color={c.muted}>{r.reply || x(`${r.crew_truck ? `Truck #${r.crew_truck}` : 'The council'} finished this at ${clock(r.resolved_at!)}. Thank you for helping keep the city clean.`, `${clock(r.resolved_at!)} ට ඉවර කළා. නගරය පිරිසිදුව තියාගන්න උදව් කළාට ස්තූතියි.`, `${clock(r.resolved_at!)} க்கு முடிந்தது. நகரைத் தூய்மையாக வைக்க உதவியதற்கு நன்றி.`)}</T></View></View></Card>
        {r.proof_path && <Card><Row><Photo size={64} path={r.proof_path} label={x('Collection proof', 'ගත්ත බවට සාක්ෂිය', 'சேகரிப்பு ஆதாரம்')} /><View style={{ flex: 1, gap: 3 }}><T f="M7" s={15}>{x('Collection proof', 'ගත්ත බවට සාක්ෂිය', 'சேகரிப்பு ஆதாரம்')}</T><T s={12} color={c.muted}>{r.crew_driver ? `${x('Photo by', 'ඡායාරූපය', 'படம்')} ${r.crew_driver} • ` : ''}{clock(r.resolved_at!)}</T></View></Row></Card>}
        <Card style={{ gap: 10, alignItems: 'center' }}><T f="M8" s={16}>{r.confirmed ? x('Your rating', 'ඔබේ අගය', 'உங்கள் மதிப்பீடு') : x('How was the service?', 'සේවාව කොහොමද?', 'சேவை எப்படி இருந்தது?')}</T>
          {r.crew_driver && <T center s={13} color={c.muted}>{r.crew_driver}{r.crew_truck ? ` · ${r.crew_truck}` : ''}</T>}
          <Row gap={2}>{[1, 2, 3, 4, 5].map((n) => <Pressable key={n} accessibilityRole="button" accessibilityLabel={`${n} / 5`} accessibilityState={{ selected: given >= n }} disabled={!!r.confirmed || !!busy} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }} onPress={() => setStars(n)}><Star size={32} color={given >= n ? '#ea8a0c' : c.dash} fill={given >= n ? '#ea8a0c' : 'transparent'} /></Pressable>)}</Row>
          {given > 0 && <T f="I6" s={13} color={c.muted}>{words[given]} · {x(`${given} out of 5`, `5න් ${given}`, `5 இல் ${given}`)}</T>}
          {r.confirmed ? <T center color={c.muted}>{r.tags.map((key) => {
            const tag = ({ clean: 'Clean pickup', polite: 'Polite crew', timely: 'On time' } as Record<string, string>)[key] ?? key
            return TAGS[tag as keyof typeof TAGS] ?? key
          }).join(' · ')}</T> : <Pills items={Object.entries(TAGS).map(([k, label]) => ({ id: k, label }))} value={tags} set={(k) => setTags(tags.includes(k) ? tags.filter((y) => y !== k) : [...tags, k])} />}</Card>
        {r.confirmed ? <Note icon={CircleCheck} text={x('You sent feedback for this report. Thank you.', 'මේකට අදහස් දුන්නා. ස්තූතියි.', 'இதற்குக் கருத்து அளித்துள்ளீர்கள். நன்றி.')} /> : <><Btn icon={Send} title={x('Submit Feedback', 'අදහස යවන්න', 'கருத்தை அனுப்பு')} disabled={!stars || busy === 'no'} busy={busy === 'ok'} onPress={() => answer(true)} /><Btn kind="text" s={14} icon={RefreshCw} title={x('Problem not fixed? Reopen report', 'හරි ගියේ නැද්ද? ආයෙ අරින්න', 'சரியாகவில்லையா? மீண்டும் திற')} disabled={busy === 'ok'} busy={busy === 'no'} onPress={() => answer(false)} /></>}
      </Screen>
    )
  }
  const closed = r.status === 'closed', steps: [string, string, string | null, 'done' | 'now' | 'wait' | 'bad', typeof Check][] = [
    [x('Report Submitted', 'පැමිණිල්ල යැව්වා', 'புகார் அனுப்பப்பட்டது'), x('Received by the council', 'සභාවට ලැබුණා', 'சபை பெற்றது'), r.created_at, 'done', Check],
    ...(closed ? [[x('Closed by the council', 'සභාව වැසුවා', 'சபை மூடியது'), r.reply ?? '', r.resolved_at, 'bad', X] as [string, string, string | null, 'bad', typeof Check]] : [
      [x('Supervisor Review', 'අධීක්ෂක බලනවා', 'மேற்பார்வையாளர் ஆய்வு'), r.assigned_at ? `${r.handled_by ?? h(home).council.name}` : x('Waiting for the ward supervisor', 'අධීක්ෂක බලනකම්', 'மேற்பார்வையாளருக்காகக் காத்திருப்பு'), r.assigned_at, r.assigned_at ? 'done' : 'now', UserCheck],
      [x('Backup Crew Dispatched', 'කණ්ඩායමක් එනවා', 'குழு அனுப்பப்பட்டது'), r.assigned_at ? [r.crew_truck && `#${r.crew_truck}`, r.crew_driver, r.slot_start && r.slot_end && `${when(new Date(r.slot_start))} ${spanText(at(r.slot_start), at(r.slot_end))}`].filter(Boolean).join(' • ') : x('Not sent yet', 'තාම යැව්වේ නෑ', 'இன்னும் அனுப்பவில்லை'), r.assigned_at, r.assigned_at ? 'now' : 'wait', Truck],
      [x('Issue Resolved', 'විසඳුවා', 'தீர்க்கப்பட்டது'), x('Expected by', 'බලාපොරොත්තු වන්නේ', 'எதிர்பார்ப்பு') + ` ${stamp(r.slot_end ?? r.due_at)}`, null, 'wait', CircleCheck],
    ] as [string, string, string | null, 'done' | 'now' | 'wait', typeof Check][])]
  return (
    <Screen tab="reports" head={<Head size={17} title={title} back={back} right={<Tag tone={tone} dot text={state} />} />} dock={<View style={{ borderRadius: 14, backgroundColor: c.card, borderWidth: 1, borderColor: c.line, padding: 12 }}><Row><Dot icon={closed ? X : r.assigned_at ? Truck : Clock} size={40} /><View style={{ flex: 1 }}><T f="I7">{closed ? x('This report is closed', 'මේක වසා ඇත', 'இந்தப் புகார் மூடப்பட்டது') : r.assigned_at ? x('A crew is on this report', 'කණ්ඩායමක් මේකට එනවා', 'குழு இதில் செயல்படுகிறது') : x('Waiting for the council', 'සභාව බලනකම්', 'சபைக்காகக் காத்திருப்பு')}</T><T s={12} color={c.muted}>{closed ? stamp(r.resolved_at) : `${x('Answer due', 'පිළිතුරක් එන්නේ', 'பதில்')} ${stamp(r.due_at)}`}</T></View></Row></View>}>
      <Card style={{ gap: 9 }}><View style={{ flexDirection: 'row', gap: 12 }}><Dot icon={Trash2} size={48} tone="amber" /><View style={{ flex: 1, gap: 4 }}><T f="M8" s={17}>{r.other || issueName(x, r.type)}</T>{r.waste && <Tag text={wasteName(x, r.waste)} />}</View></View><Row gap={8}><Clock size={15} color={c.muted} /><T s={13} color={c.muted}>{x('Submitted', 'යැව්වේ', 'அனுப்பியது')} {stamp(r.created_at)}</T></Row><Row gap={8}><MapPin size={15} color={c.muted} /><T s={13} color={c.muted} style={{ flex: 1 }}>{r.address}</T></Row>
        {r.assigned_at && (r.crew_truck || r.crew_driver) && <Row style={{ borderRadius: 12, backgroundColor: c.bg, padding: 11 }}><Truck size={18} color={c.accent} /><View style={{ flex: 1 }}><T s={12} color={c.muted}>{x('Assigned crew', 'එන කණ්ඩායම', 'நியமித்த குழு')}</T><T f="I7">{[r.crew_truck && `#${r.crew_truck}`, r.crew_driver].filter(Boolean).join(' • ')}</T></View></Row>}</Card>
      <Card style={{ gap: 12 }}><Label>{x('Live resolution timeline', 'දැන් තත්ත්වය', 'நேரலை முன்னேற்றம்')}</Label><View>{steps.map(([a, b, t, s, Icon], i) => <View key={a} style={{ flexDirection: 'row', gap: 12, minHeight: i < steps.length - 1 ? 60 : 40 }}>
        {i < steps.length - 1 && <View style={{ position: 'absolute', left: 13, top: 28, bottom: 0, width: 2, backgroundColor: s === 'done' ? c.go : c.line }} />}
        <View style={{ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: s === 'done' ? '#16a34a' : s === 'now' ? '#047857' : s === 'bad' ? '#dc2626' : c.card, borderWidth: s === 'wait' ? 1.5 : 0, borderColor: c.dash }}><Icon size={14} color={s === 'wait' ? c.faint : '#fff'} /></View>
        <View style={{ flex: 1 }}><Row gap={8}><T f="I7" color={s === 'wait' ? c.muted : c.ink} style={{ flex: 1 }}>{a}</T>{t && <T s={12} color={c.muted}>{clock(t)}</T>}</Row><T s={13} color={c.muted}>{b}</T></View></View>)}</View></Card>
      {r.reply && !closed && <Note icon={MessageSquareText} title={x('Message from the council', 'සභාවෙන් පණිවිඩයක්', 'சபையின் செய்தி')} text={r.reply} />}
      {(r.photo_path || r.note) && <Card style={{ gap: 10 }}><T f="M8" s={16}>{x('Submitted Evidence', 'යැව්ව සාක්ෂි', 'அனுப்பிய ஆதாரம்')}</T>{r.photo_path && <Photo path={r.photo_path} label={x('Your photo', 'ඡායාරූපය', 'உங்கள் படம்')} />}{r.more_photos.length > 0 && <Row>{r.more_photos.map((p) => <Photo key={p} path={p} size={84} label={x('Your photo', 'ඡායාරූපය', 'உங்கள் படம்')} />)}</Row>}{r.note && <T color={c.muted}>{r.note}</T>}</Card>}
      <Link style={{ alignSelf: 'center', paddingVertical: 8 }} icon={Headset} title={x('Contact Ward Support', 'සභාවට කතා කරන්න', 'வட்டார உதவியைத் தொடர்பு கொள்')} onPress={() => router.push('/help')} />
    </Screen>
  )
}
const h = (home: ReturnType<typeof useResident>['home']) => home.data!

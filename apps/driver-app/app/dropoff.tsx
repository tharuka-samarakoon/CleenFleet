import { clock, must } from '@cleenfleet/shared'
import { Card, db, Dot, Field, getPhoto, Label, Link, Row, Screen, sendPhoto, T, useAct, useApp } from '@cleenfleet/ui'
import { Redirect, router } from 'expo-router'
import { Building2, Camera, Check, FileText, Scale } from 'lucide-react-native'
import { useState } from 'react'
import { Image, View } from 'react-native'
import { useDriver } from '../lib/data'
import { B, Bar, Chip, Tap } from '../lib/parts'

export default function DropOff() {
  const { x, c } = useApp(), d = useDriver(), t = d.trip, [kg, setKg] = useState(''), [ticket, setTicket] = useState(''), [uri, setUri] = useState<string | null>(null), [at, setAt] = useState(''), [busy, act] = useAct()
  if (!t || t.status !== 'completed') return <Redirect href="/" />
  const w = Number(kg.replace(',', '.')), good = w > 0 && w <= 40, ok = good && ticket.trim().length > 2
  const shoot = () => act('photo', async () => { const p = await getPhoto('camera'); if (p) { setUri(p); setAt(clock(new Date())) } })
  const save = () => act('save', async () => { await must(db.rpc('save_dropoff', { p_trip: t.id, p_weight: w, p_ticket: ticket, p_photo: uri ? await sendPhoto(d.userId, uri) : null })); await d.reload(); router.replace('/finished') })
  return (
    <Screen tab="home" head={<Bar title={x('End shift & drop-off', 'බර කිරීම', 'பணி முடிவு & எடை')} sub={`${x('Verification', 'තහවුරු කිරීම', 'சரிபார்ப்பு')} · ${d.w!.route!.code}`} chip={<Chip tone="blue" text={x('Step 2 of 2', 'පියවර 2/2', 'படி 2/2')} />} />} dock={<B icon={Check} title={x('Finish shift', 'වැඩ අවසන්', 'பணியை முடி')} disabled={!ok} busy={busy === 'save'} onPress={save} />}>
      <Tap icon={Building2} title={d.w!.council.station ?? x('Transfer station', 'මධ්‍යස්ථානය', 'பரிமாற்ற நிலையம்')} sub={`${x('Shift ended', 'වැඩ ඉවර වුණේ', 'பணி முடிந்தது')} ${clock(t.ended_at!)}`} />
      <Field label={x('Net weight (tonnes)', 'ශුද්ධ බර (ටොන්)', 'நிகர எடை (டன்)')} icon={Scale} value={kg} onChangeText={setKg} keyboardType="decimal-pad" placeholder="6.4" ok={good} error={kg !== '' && !good ? x('Between 0 and 40 tonnes', 'ටොන් 0ත් 40ත් අතර', '0 – 40 டன்') : undefined} />
      <Field label={x('Weighbridge ticket no.', 'බර පත්‍ර අංකය', 'எடைச் சீட்டு எண்')} icon={FileText} value={ticket} onChangeText={setTicket} autoCapitalize="characters" autoCorrect={false} maxLength={30} placeholder="WB-1223-0874" ok={ticket.trim().length > 2} />
      <Card pad={13} style={{ gap: 12 }}><Row style={{ justifyContent: 'space-between' }}><Label color={c.accent}>{x('Weighbridge receipt photo', 'බර පත්‍රයේ ඡායාරූපය', 'எடைச் சீட்டுப் படம்')}</Label>{uri && <Chip icon={Check} text={x('Attached', 'දැම්මා', 'இணைக்கப்பட்டது')} />}</Row>
        {uri ? <Row><Image source={{ uri }} style={{ width: 56, height: 64, borderRadius: 10 }} accessibilityLabel={x('Receipt', 'පත්‍රය', 'சீட்டு')} /><View style={{ flex: 1 }}><T f="I7">{x('Receipt photo', 'පත්‍රයේ ඡායාරූපය', 'சீட்டுப் படம்')}</T><T s={12} color={c.muted}>{x('Taken', 'ගත්තේ', 'எடுத்தது')} {at}</T></View><Link s={13} title={x('Retake', 'ආයෙ ගන්න', 'மீண்டும் எடு')} onPress={shoot} /></Row> : <Row><Dot icon={FileText} r={10} /><B kind="line" h={46} s={14} style={{ flex: 1 }} icon={Camera} busy={busy === 'photo'} title={x('Take a photo', 'ඡායාරූපයක් ගන්න', 'படம் எடு')} onPress={shoot} /></Row>}</Card>
    </Screen>
  )
}

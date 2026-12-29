import { art, Card, getPhoto, Label, Link, Ok, Row, Screen, sendPhoto, Switch, T, useAct, useApp } from '@cleenfleet/ui'
import { router } from 'expo-router'
import { Camera, Check, ShieldCheck } from 'lucide-react-native'
import { useState } from 'react'
import { Image, View } from 'react-native'
import { useDriver } from '../lib/data'
import { B, Bar, Chip } from '../lib/parts'

export default function CheckPage() {
  const { x, c } = useApp(), d = useDriver(), [busy, act] = useAct(), [uri, setUri] = useState<string | null>(null), ok = d.plan.checks
  const list: [string, string, string][] = [
    ['brakes', x('Brakes & steering', 'තිරිංග සහ සුක්කානම', 'பிரேக், ஸ்டீயரிங்'), x('Pedal firm · no pull', 'පැඩලය හොඳයි · පැත්තකට අදින්නේ නෑ', 'பெடல் உறுதி')], ['hydraulics', x('Hydraulic compactor', 'හයිඩ්‍රොලික් යන්ත්‍රය', 'ஹைட்ராலிக் கம்பாக்டர்'), x('No leaks · blade moves freely', 'කාන්දු නෑ · තලය හොඳට යනවා', 'கசிவு இல்லை')],
    ['gps', x('GPS & phone holder', 'GPS සහ ෆෝන් රඳවනය', 'GPS, ஃபோன் ஹோல்டர்'), x('Phone fixed · charger works', 'ෆෝන් එක සවි · චාජර් වැඩ', 'ஃபோன் பொருத்தம் · சார்ஜர் சரி')], ['fuel', x('Fuel level', 'ඉන්ධන', 'எரிபொருள்'), x('Above ¼ tank', 'ටැංකියෙන් ¼ට වැඩි', '¼ க்கு மேல்')], ['safety', x('Safety equipment', 'ආරක්ෂක උපකරණ', 'பாதுகாப்பு உபகரணம்'), x('Gloves, vest, cones, first-aid', 'අත්වැසුම්, කබාය, කෝන්, ප්‍රථමාධාර', 'கையுறை, உடுப்பு, கூம்பு, முதலுதவி')],
  ]
  const n = list.filter(([k]) => ok[k]).length, all = n === list.length
  const set = (k: string, v: boolean) => d.setPlan((p) => ({ ...p, checks: { ...p.checks, [k]: v } }))
  const shoot = () => act('photo', async () => { const p = await getPhoto('camera'); if (p) setUri(p) })
  const next = () => act('next', async () => { if (uri) { const photo = await sendPhoto(d.userId, uri); d.setPlan((p) => ({ ...p, photo })) } router.push('/location') })
  return (
    <Screen tab="home" head={<Bar to="/crew" title={x('Check your truck', 'ට්‍රක් එක බලන්න', 'வண்டியைச் சரிபார்')} sub={x('Step 2 of 3 · Before you start', 'පියවර 2/3 · පටන් ගන්න කලින්', 'படி 2/3 · தொடங்கும் முன்')} chip={<Chip tone={all ? 'green' : 'amber'} icon={all ? Check : undefined} text={`${n} / ${list.length}`} />} />}
      dock={<B icon={ShieldCheck} title={x('Truck checked · Continue', 'බැලුවා · ඉදිරියට', 'சரிபார்த்தது · தொடர்')} disabled={!all} busy={busy === 'next'} onPress={next} />}>
      <Card style={{ gap: 18 }}>{list.map(([k, a, b]) => <Row key={k}><Ok on={!!ok[k]} /><View style={{ flex: 1 }}><T f="I7">{a}</T><T s={12} color={c.muted}>{b}</T></View><Switch go label={a} on={!!ok[k]} set={(v) => set(k, v)} /></Row>)}</Card>
      <Card pad={12} style={{ gap: 10 }}><Row style={{ justifyContent: 'space-between' }}><Label color={c.accent}>{x('Vehicle condition photo', 'ට්‍රක් එකේ ඡායාරූපය', 'வண்டியின் படம்')}</Label>{uri && <Link s={13} title={x('Retake', 'ආයෙ ගන්න', 'மீண்டும் எடு')} onPress={shoot} />}</Row>
        {uri ? <Image source={{ uri }} style={{ width: '100%', height: 150, borderRadius: 12 }} accessibilityLabel={x('Truck photo', 'ට්‍රක් ඡායාරූපය', 'வண்டி படம்')} /> : <><Image source={art.truck} style={{ width: '100%', height: 110, borderRadius: 12, opacity: 0.35 }} /><B kind="line" h={46} s={15} icon={Camera} busy={busy === 'photo'} title={x('Take a photo (optional)', 'ඡායාරූපයක් ගන්න (කැමති නම්)', 'படம் எடு (விரும்பினால்)')} onPress={shoot} /></>}</Card>
    </Screen>
  )
}

import { Card, Dot, Label, Line, Row, Screen, Switch, T, useApp } from '@cleenfleet/ui'
import { router } from 'expo-router'
import { Check, Clock, ShieldCheck } from 'lucide-react-native'
import type { ReactNode } from 'react'
import { View } from 'react-native'
import { useDriver } from '../lib/data'
import { B, Bar, Chip, Initials, spanShort } from '../lib/parts'

export default function CrewPage() {
  const { x, c } = useApp(), d = useDriver(), { me, driver, route, truck, crew, slot, check } = d.w!, on = d.plan.crew ?? crew.map((m) => m.full_name)
  const flip = (name: string) => d.setPlan((p) => ({ ...p, crew: on.includes(name) ? on.filter((i) => i !== name) : [...on, name] }))
  const row = (name: string, sub: string, right: ReactNode, first = false) => <Row key={name} style={{ paddingVertical: 11, paddingHorizontal: 14, borderTopWidth: first ? 0 : 1, borderColor: c.line }}><Initials name={name} size={38} /><View style={{ flex: 1 }}><T f="I7">{name}</T><T s={12} color={c.muted}>{sub}</T></View>{right}</Row>
  return (
    <Screen tab="home" head={<Bar title={x('Check your crew', 'කණ්ඩායම බලන්න', 'குழுவைச் சரிபார்')} sub={x('Step 1 of 3 · Before you start', 'පියවර 1/3 · පටන් ගන්න කලින්', 'படி 1/3 · தொடங்கும் முன்')} chip={<Chip icon={ShieldCheck} tone={check?.status === 'passed' ? 'green' : 'blue'} text={check?.status === 'passed' ? x('Verified', 'තහවුරුයි', 'சரி') : x('Signed in', 'ඇතුල් වුණා', 'உள்நுழைந்தது')} />} />} dock={<B icon={Check} title={x('Crew confirmed', 'කණ්ඩායම හරි', 'குழு சரி')} onPress={() => router.push('/check')} />}>
      <Card style={{ gap: 6 }}><Dot icon={ShieldCheck} size={44} r={12} /><Row style={{ justifyContent: 'space-between', marginTop: 4 }}><Label color={c.accent}>{x("Today's route", 'අද මාර්ගය', 'இன்றைய பாதை')}</Label>{slot && <Chip icon={Clock} bg={c.soft} fg={c.accent} text={spanShort(slot.start_time, slot.end_time)} />}</Row><T f="M8" s={18}>{x('Route', 'මාර්ගය', 'பாதை')} {route?.code} · {route?.zone || route?.area}</T><View><Line first k={x('Truck', 'ට්‍රක්', 'வண்டி')} v={`${truck?.code} · ${truck?.plate}`} /><Line k={x('Stops', 'නැවතුම්', 'நிறுத்தங்கள்')} v={`${d.stops.length} · ${d.km.toFixed(1)} km`} /></View></Card>
      <Label>{x('Crew on board', 'ට්‍රක් එකේ ඉන්න අය', 'வண்டியில் உள்ளவர்கள்')}</Label>
      <Card pad={0}>{row(me.full_name, `${x('Driver', 'රියදුරු', 'ஓட்டுநர்')} · ${driver.code}`, <Chip bg={c.soft} fg={c.accent} text={x('Driver', 'රියදුරු', 'ஓட்டுநர்')} />, true)}{crew.map((m) => row(m.full_name, `${x('Collector', 'එකතු කරන්නා', 'சேகரிப்பவர்')} · ${m.code}`, <Switch go label={m.full_name} on={on.includes(m.full_name)} set={() => flip(m.full_name)} />))}</Card>
    </Screen>
  )
}

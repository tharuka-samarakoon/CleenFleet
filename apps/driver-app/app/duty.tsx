import { dayMonth, dayName, shortDay, longDay, upcoming } from '@cleenfleet/shared'
import { Card, Label, Line, Row, Screen, T, useApp } from '@cleenfleet/ui'
import { router } from 'expo-router'
import { Calendar, Truck } from 'lucide-react-native'
import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { useDriver } from '../lib/data'
import { areaOf, B, Bar, Chip, Duty, spanShort, Tap } from '../lib/parts'

export default function DutySchedule() {
  const { x, c, t, lang } = useApp(), d = useDriver(), { route, truck, slots, council } = d.w!, monday = new Date(), now = new Date().getDay(), [at, setAt] = useState(now)
  monday.setDate(monday.getDate() - ((now + 6) % 7))
  const week = upcoming(slots, 7, monday), day = week.find((w) => w.date.getDay() === at)!, next = upcoming(slots, 14).slice(1).filter((n) => n.slot).slice(0, 2), today = at === now
  return (
    <Screen tab="home" head={<Bar title={x('Duty schedule', 'වැඩ දින', 'பணி அட்டவணை')} sub={council.depot ?? council.name} chip={<Duty />} />} dock={<B kind="line" icon={Truck} title={x('View assigned truck', 'ට්‍රක් එක බලන්න', 'வண்டியைப் பார்')} onPress={() => router.push('/truck')} />}>
      <Row gap={6}>{week.map(({ date, slot }) => { const on = date.getDay() === at; return <Pressable key={date.getDay()} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${longDay(lang, date.getDay())} ${date.getDate()}`} onPress={() => setAt(date.getDay())} style={{ flex: 1, height: 61, borderRadius: 12, borderWidth: 1, borderColor: on ? c.brand : c.line, backgroundColor: on ? c.brand : c.card, alignItems: 'center', justifyContent: 'center', gap: 2, opacity: slot || on ? 1 : 0.5 }}><T f="I6" s={11} color={on ? c.onBrand : c.muted} numberOfLines={1}>{lang === 'en' ? dayName(lang, date.getDay())[0] : shortDay(lang, date.getDay())}</T><T f="M8" s={16} color={on ? c.onBrand : c.ink}>{date.getDate()}</T></Pressable> })}</Row>
      <Card style={{ borderWidth: 2, borderColor: c.accent, gap: 4 }}><Row style={{ justifyContent: 'space-between' }}><Label color={c.accent}>{`${today ? `${x('Today', 'අද', 'இன்று')} · ` : ''}${longDay(lang, at)} ${dayMonth(lang, day.date)}`}</Label><Chip tone={day.slot ? 'green' : 'grey'} text={day.slot ? x('Assigned', 'පවරලා', 'ஒதுக்கப்பட்டது') : x('Rest day', 'නිවාඩු', 'ஓய்வு')} /></Row><T f="M8" s={20}>{day.slot ? `${x('Route', 'මාර්ගය', 'பாதை')} ${route?.code ?? '–'}` : x('No collection', 'වැඩ නෑ', 'சேகரிப்பு இல்லை')}</T>
        {day.slot && <View><Line first k={x('Time', 'වේලාව', 'நேரம்')} v={spanShort(day.slot.start_time, day.slot.end_time)} /><Line k={x('Area', 'ප්‍රදේශය', 'பகுதி')} v={areaOf(route)} /><Line k={x('Truck', 'ට්‍රක්', 'வண்டி')} v={`${truck?.code ?? '–'} · ${t(day.slot.waste)}`} /></View>}</Card>
      <Label>{x('Upcoming shifts', 'ඊළඟ වාර', 'அடுத்த பணிகள்')}</Label>
      {next.map(({ date, slot }) => <Tap key={date.toISOString()} icon={Calendar} title={`${dayName(lang, date.getDay())} ${date.getDate()} · ${route?.code} · ${spanShort(slot!.start_time, slot!.end_time)}`} sub={`${t(slot!.waste)} · ${route?.ward}`} />)}
    </Screen>
  )
}

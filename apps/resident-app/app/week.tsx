import type { Waste } from '@cleenfleet/types'
import { Card, Head, Place, Row, Screen, Seg, T, Tag, useApp } from '@cleenfleet/ui'
import { router } from 'expo-router'
import { Bell, Check, ChevronLeft, ChevronRight, CircleAlert, Clock } from 'lucide-react-native'
import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { goBack } from '../lib/auth'
import { useResident } from '../lib/data'
import { shortDay } from '@cleenfleet/shared'
import { dayMonth, dayName, monthName, spanShort } from '../lib/dates'
import { waste, wasteName } from '../lib/looks'
import { areaText, dayKey, daysTo, weekOf } from '../lib/parts'

export default function Week() {
  const { x, c, lang } = useApp(), { slots, home, history } = useResident(), h = home.data!, [mode, setMode] = useState<'week' | 'month'>('week'), [at, setAt] = useState(() => new Date())
  const move = (n: number) => { const d = new Date(at); if (mode === 'week') d.setDate(d.getDate() + 7 * n); else { d.setDate(1); d.setMonth(d.getMonth() + n) } setAt(d) }
  const week = weekOf(at), month = (() => { const f = new Date(at.getFullYear(), at.getMonth(), 1, 12), first = weekOf(f)[0], n = Math.ceil(((f.getDay() + 6) % 7 + new Date(at.getFullYear(), at.getMonth() + 1, 0).getDate()) / 7) * 7; return Array.from({ length: n }, (_, i) => { const d = new Date(first); d.setDate(first.getDate() + i); return d }) })()
  const known = (d: Date) => { const p = history.find((y) => y.date === dayKey(d)), n = daysTo(d), done = p?.status ?? (n === 0 && ['collected', 'skipped', 'blocked', 'missed'].includes(h.state) ? h.state : null); return { p, n, done } }
  const open = (d: Date) => router.push({ pathname: '/collection', params: { date: d.toISOString() } })
  const badge = (d: Date) => { const { n, done } = known(d); return done === 'collected' ? <Tag icon={Check} text={x('Collected', 'ගත්තා', 'சேகரித்தது')} /> : done ? <Tag tone="red" icon={CircleAlert} text={x('Missed', 'මඟ හැරුණා', 'தவறியது')} /> : n < 0 ? <Tag tone="grey" text={x('No record', 'සටහනක් නෑ', 'பதிவு இல்லை')} /> : n === 0 ? <Tag bg={c.soft} fg={c.accent} icon={Bell} text={x('Today', 'අද', 'இன்று')} /> : n === 1 ? <Tag bg={c.soft} fg={c.accent} icon={Bell} text={x('Tomorrow', 'හෙට', 'நாளை')} /> : <Tag tone="grey" icon={Clock} text={x('Upcoming', 'ඉදිරියට', 'வரவுள்ளது')} /> }
  const arrow = (Icon: typeof Clock, n: number, label: string) => <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => move(n)} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c.soft, alignItems: 'center', justifyContent: 'center' }}><Icon size={18} color={c.accent} /></Pressable>
  const cell = (d: Date, dim = false) => { const s = slots.find((y) => y.dow === d.getDay()), today = daysTo(d) === 0, next = daysTo(d) === 1 && !!s; return <Pressable key={dayKey(d)} accessibilityRole="button" accessibilityLabel={`${dayName(lang, d.getDay())} ${d.getDate()}`} disabled={!s} onPress={() => open(d)} style={{ width: '14.28%', alignItems: 'center' }}><View style={{ width: '100%', maxWidth: 42, height: mode === 'week' ? 60 : 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', gap: 2, borderWidth: today ? 2 : 0, borderColor: c.accent, backgroundColor: next ? c.brand : 'transparent', opacity: dim ? 0.35 : 1 }}>{mode === 'week' && <T s={12} h={15} color={next ? c.onBrand : c.muted}>{shortDay(lang, d.getDay())}</T>}<T f="M8" s={16} h={20} color={next ? c.onBrand : c.ink}>{d.getDate()}</T><View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: s ? (next ? c.onBrand : waste[s.waste].color) : 'transparent' }} /></View></Pressable> }
  return (
    <Screen tab="schedule" head={<Head title={x('Collection Calendar', 'දින දර්ශනය', 'சேகரிப்பு நாட்காட்டி')} chip={<Place text={areaText(h)} />} back={() => goBack('/schedule')} />}>
      <Seg soft items={[{ id: 'week', label: x('Week', 'සතිය', 'வாரம்') }, { id: 'month', label: x('Month', 'මාසය', 'மாதம்') }]} value={mode} set={setMode} />
      <Card pad={12} style={{ gap: 12 }}><Row style={{ justifyContent: 'space-between' }}>{arrow(ChevronLeft, -1, x('Earlier', 'කලින්', 'முந்தைய'))}<T f="M7" s={15}>{mode === 'week' ? `${week[0].getMonth() === week[6].getMonth() ? week[0].getDate() : dayMonth(lang, week[0])} – ${dayMonth(lang, week[6], true)}` : `${monthName(lang, at, true)} ${at.getFullYear()}`}</T>{arrow(ChevronRight, 1, x('Later', 'පස්සේ', 'அடுத்த'))}</Row>
        {mode === 'month' && <View style={{ flexDirection: 'row' }}>{week.map((d) => <T key={d.getDay()} s={12} center color={c.muted} style={{ width: '14.28%' }}>{shortDay(lang, d.getDay())}</T>)}</View>}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 4 }}>{(mode === 'week' ? week : month).map((d) => cell(d, mode === 'month' && d.getMonth() !== at.getMonth()))}</View></Card>
      {mode === 'week' ? <Card pad={0}>{week.map((d, i) => { const s = slots.find((y) => y.dow === d.getDay()), W = s && waste[s.waste], { p } = known(d); return (
        <Pressable key={d.getDay()} disabled={!s} accessibilityRole="button" accessibilityLabel={`${dayName(lang, d.getDay())} ${s ? wasteName(x, s.waste) : ''}`} onPress={() => open(d)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, minHeight: 58, paddingVertical: 8 }}>
          <View style={{ width: 34 }}><T s={12} h={15} color={c.muted}>{shortDay(lang, d.getDay())}</T><T f="M8" s={16} h={20}>{d.getDate()}</T></View>
          {W ? <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: c[`${W.tone}Bg`], alignItems: 'center', justifyContent: 'center' }}><W.icon size={17} color={c[W.tone]} /></View> : <View style={{ width: 34, height: 34, borderRadius: 17, borderWidth: 1.5, borderStyle: 'dashed', borderColor: c.dash }} />}
          <View style={{ flex: 1 }}><T f="I7" color={s ? c.ink : c.muted}>{s ? wasteName(x, s.waste, true) : x('No collection', 'එකතුවක් නෑ', 'சேகரிப்பு இல்லை')}</T><T s={12} color={c.muted}>{s ? (p?.at ? `${x('At', 'වේලාව', 'நேரம்')} ${new Date(p.at).toTimeString().slice(0, 5)}` : spanShort(s.start_time, s.end_time)) : x('Rest day', 'නිවාඩු දවසක්', 'ஓய்வு நாள்')}</T></View>{s && badge(d)}
        </Pressable>) })}</Card>
        : <Card style={{ gap: 10 }}>{(['wet', 'recycle', 'general'] as Waste[]).filter((k) => slots.some((s) => s.waste === k)).map((k) => <Row key={k} gap={9}><View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: waste[k].color }} /><T f="I6" style={{ flex: 1 }}>{wasteName(x, k)}</T><T s={13} color={c.muted}>{slots.filter((s) => s.waste === k).map((s) => dayName(lang, s.dow)).join(', ')}</T></Row>)}</Card>}
    </Screen>
  )
}

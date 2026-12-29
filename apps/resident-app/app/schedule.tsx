import { dayMonth, dayName, monthName, spanShort as span, spanText, timeText } from '../lib/dates'
import { Btn, Card, Empty, Head, Link, Place, Row, Screen, SwitchRow, T, Tag, useApp } from '@cleenfleet/ui'
import { router } from 'expo-router'
import { Bell, Calendar, CalendarX, Lightbulb } from 'lucide-react-native'
import { Pressable, View } from 'react-native'
import { goBack } from '../lib/auth'
import { useResident } from '../lib/data'
import { binName, sorting, waste, wasteName } from '../lib/looks'
import { areaText, dayKey, daysTo, Offline, useNext, useWhen, weekOf } from '../lib/parts'

export default function Schedule() {
  const { x, c, lang } = useApp(), { slots, days, home, alerts, setAlert } = useResident(), next = useNext(), when = useWhen(), week = weekOf(new Date()), open = (d: Date) => router.push({ pathname: '/collection', params: { date: d.toISOString() } })
  const li = lang === 'en' ? 0 : lang === 'si' ? 1 : 2, later = days.filter((d) => d.slot && d !== next && daysTo(d.date) > 0).slice(0, 4), list = next ? [next, ...later] : later
  const early = (t: string) => { const [h, m] = t.split(':').map(Number), n = h * 60 + m - 15; return timeText(`${Math.floor(n / 60)}:${n % 60}`) }
  return (
    <Screen tab="schedule" strip={<Offline />} head={<View style={{ backgroundColor: c.card, borderBottomWidth: 1, borderColor: c.line }}>
      <View style={{ marginBottom: -8 }}><Head size={24} chevron title={x('Collection Schedule', 'කසළ ගන්න දවස්', 'சேகரிப்பு அட்டவணை')} chip={<Place text={areaText(home.data!)} />} back={() => goBack('/')} right={<Pressable accessibilityRole="button" accessibilityLabel={x('Calendar', 'දින දර්ශනය', 'நாட்காட்டி')} onPress={() => router.push('/week')} style={{ width: 40, height: 40, borderRadius: 12, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center' }}><Calendar size={19} color={c.accent} /></Pressable>} /></View>
      <View style={{ backgroundColor: c.card, paddingHorizontal: 20, paddingTop: 4, paddingBottom: 12, gap: 8 }}><T f="M7" s={16}>{monthName(lang, new Date(), true)} {new Date().getFullYear()}</T>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>{week.map((d) => { const s = slots.find((y) => y.dow === d.getDay()), today = daysTo(d) === 0, nx = next && dayKey(next.date) === dayKey(d); return (
          <Pressable key={d.getDay()} accessibilityRole="button" accessibilityLabel={`${dayName(lang, d.getDay())} ${d.getDate()}`} disabled={!s} onPress={() => open(d)} style={{ width: 46, height: 66, borderRadius: 12, alignItems: 'center', justifyContent: 'center', gap: 2, borderWidth: today ? 2 : 0, borderColor: c.accent, backgroundColor: today ? c.greenBg : 'transparent' }}>
            <T f="I6" s={12} h={15} color={nx || today ? c.accent : c.muted}>{dayName(lang, d.getDay())}</T><View style={{ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: nx && !today ? c.brand : 'transparent' }}><T f="M8" s={16} color={nx && !today ? c.onBrand : c.ink}>{d.getDate()}</T></View><View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: s ? waste[s.waste].color : 'transparent' }} />
          </Pressable>) })}</View></View>
    </View>}>
      {next ? <Pressable accessibilityRole="button" accessibilityLabel={x('Next collection', 'ඊළඟ එකතුව', 'அடுத்த சேகரிப்பு')} onPress={() => open(next.date)} style={{ borderRadius: 16, borderWidth: 2, borderColor: c.mint, backgroundColor: c.greenBg, padding: 16, gap: 8 }}>
        <Row style={{ justifyContent: 'space-between' }}><View style={{ borderRadius: 99, backgroundColor: c.brand, paddingHorizontal: 11, paddingVertical: 3 }}><T f="I7" s={12} color={c.onBrand}>{x('NEXT COLLECTION', 'ඊළඟ එකතුව', 'அடுத்த சேகரிப்பு')} • {dayMonth(lang, next.date).toUpperCase()}</T></View><T f="I7" s={12} color={c.accent}>{binName(x, next.slot!.waste)}</T></Row>
        <View><T f="M8" s={16}>{when(next.date)} • {wasteName(x, next.slot!.waste)}</T><T f="I6" color={c.accent}>{spanText(next.slot!.start_time, next.slot!.end_time)}</T></View>
        <Row gap={10} style={{ borderRadius: 10, borderWidth: 1, borderColor: c.line, backgroundColor: c.card, padding: 11 }}><Lightbulb size={17} color={c.amber} /><T s={13} style={{ flex: 1 }}>{x(`Please place your ${binName(x, next.slot!.waste).toLowerCase()} by the curb before ${early(next.slot!.start_time)}.`, `${binName(x, next.slot!.waste)} ${early(next.slot!.start_time)} ට කලින් පාර අයිනෙන් තියන්න.`, `${binName(x, next.slot!.waste)} ஐ ${early(next.slot!.start_time)} க்கு முன் சாலையோரம் வைக்கவும்.`)}</T></Row>
      </Pressable> : <Empty icon={CalendarX} title={x('No pickup days yet', 'තාම දවස් දාලා නෑ', 'நாட்கள் இன்னும் இல்லை')} text={x('Your council has not published a timetable for this route.', 'සභාව තාම කාලසටහන දාලා නෑ.', 'சபை இன்னும் அட்டவணையை வெளியிடவில்லை.')} />}
      {list.length > 0 && <Row style={{ justifyContent: 'space-between', marginTop: 4 }}><T f="M8" s={20}>{x('Upcoming Collections', 'ඊළඟ දවස්', 'வரும் சேகரிப்புகள்')}</T><Link s={13} title={x('Waste Guide', 'වෙන් කරන හැටි', 'வழிகாட்டி')} onPress={() => router.push('/guide')} /></Row>}
      {list.map(({ date, slot }) => { const w = waste[slot!.waste], n = daysTo(date); return (
        <Card key={dayKey(date)} pad={12} label={wasteName(x, slot!.waste)} onPress={() => open(date)}><View style={{ flexDirection: 'row', gap: 12 }}><View style={{ width: 6, borderRadius: 3, backgroundColor: w.color }} /><View style={{ flex: 1, gap: 3 }}>
          <Row gap={6} style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}><T s={13} color={c.muted}>{dayName(lang, date.getDay())}, {dayMonth(lang, date)} • {span(slot!.start_time, slot!.end_time)}</T><Tag tone={n < 2 ? 'green' : w.tone} text={n === 0 ? x('Today', 'අද', 'இன்று') : n === 1 ? x('Tomorrow', 'හෙට', 'நாளை') : x(`In ${n} Days`, `දවස් ${n}කින්`, `${n} நாட்களில்`)} /></Row>
          <T f="M8" s={16}>{wasteName(x, slot!.waste)} {sorting[slot!.waste].kinds?.[li] ?? ''}</T><T s={13} color={c.muted} numberOfLines={1}>{sorting[slot!.waste].yes.slice(0, 3).map((y) => y[li]).join(', ')}</T></View></View></Card>) })}
      {list.length > 0 && <Card><SwitchRow first icon={Bell} label={x('Collection Reminders', 'මතක් කිරීම්', 'நினைவூட்டல்கள்')} sub={x('The night before at 8:00 PM', 'කලින් දවසේ රෑ 8:00 ට', 'முந்தைய இரவு 8:00 மணிக்கு')} on={alerts.night} set={(v) => setAlert('night', v)} /></Card>}
      {!next && <Btn kind="line" title={x('Waste Guide', 'වෙන් කරන හැටි', 'வழிகாட்டி')} onPress={() => router.push('/guide')} />}
    </Screen>
  )
}

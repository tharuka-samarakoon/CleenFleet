import { Btn, Card, Empty, Head, Row, Screen, SwitchRow, T, toast, useAct, useApp } from '@cleenfleet/ui'
import { useLocalSearchParams } from 'expo-router'
import { CalendarPlus, CalendarX, CircleCheck, CircleX, Moon, Sun, Truck } from 'lucide-react-native'
import { View } from 'react-native'
import { goBack } from '../lib/auth'
import { useResident } from '../lib/data'
import { dayMonth, dayName, monthName, spanText } from '../lib/dates'
import { sorting, waste, wasteName } from '../lib/looks'
import { daysTo, useWhen } from '../lib/parts'
import { addToCalendar } from '../lib/reminders'

export default function Collection() {
  const { date } = useLocalSearchParams<{ date?: string }>(), { x, c, lang } = useApp(), { slots, home, alerts, setAlert } = useResident(), h = home.data!, when = useWhen(), [busy, act] = useAct()
  const d = date ? new Date(date) : new Date(), s = slots.find((y) => y.dow === d.getDay()), li = lang === 'en' ? 0 : lang === 'si' ? 1 : 2, head = <Head title={x('Collection Details', 'එකතුවේ විස්තර', 'சேகரிப்பு விவரங்கள்')} back={() => goBack('/schedule')} />
  const liveWaste = daysTo(d) === 0 ? h.truck?.waste : null
  const kind = liveWaste ?? s?.waste
  if (!kind) return <Screen tab="schedule" head={head}><Empty icon={CalendarX} title={x('No collection on this day', 'මේ දවසේ එකතුවක් නෑ', 'இந்த நாளில் சேகரிப்பு இல்லை')} /></Screen>
  const regular = s?.waste === kind, W = waste[kind], eve = new Date(d); eve.setDate(eve.getDate() - 1)
  const examples = (list: [string, string, string][]) => <T h={21} color={c.muted}>{list.map((item) => item[li]).join(', ')}</T>
  const past = daysTo(d) < 0
  const add = () => act('cal', async () => { if (daysTo(d) < 0) return; if (!alerts.night && !alerts.morning) await setAlert('night', true); const ok = await addToCalendar(slots, { night: alerts.night || !alerts.morning, morning: alerts.morning }, lang); toast(ok ? x('Pickup days added to your calendar', 'දවස් කැලැන්ඩරයට දැම්මා', 'நாட்காட்டியில் சேர்க்கப்பட்டது') : x('Calendar access is off', 'කැලැන්ඩරයට අවසර නෑ', 'நாட்காட்டி அனுமதி இல்லை'), undefined, undefined, !ok) })
  return (
    <Screen tab="schedule" head={head}>
      <View style={{ borderRadius: 16, backgroundColor: '#14532d', padding: 16, gap: 6 }}><View style={{ alignSelf: 'flex-start', paddingVertical: 2 }}><T f="I7" s={12} color="#fff">{(when(d) === dayMonth(lang, d) ? dayName(lang, d.getDay()) : when(d)).toUpperCase()}</T></View><T f="M8" s={22} color="#fff">{d.getDate()} {monthName(lang, d, true)} {d.getFullYear()}</T><Row gap={7}><W.icon size={16} color="#d7efe0" /><T color="#d7efe0">{wasteName(x, kind)} • {regular ? spanText(s.start_time, s.end_time) : x('Extra pickup in progress', 'අමතර එකතුව සිදුවෙමින් පවතී', 'கூடுதல் சேகரிப்பு நடைபெறுகிறது')}</T></Row><Row gap={7}><Truck size={16} color="#d7efe0" /><T color="#d7efe0">{h.truck?.code ? `${x('Truck', 'ට්‍රක්', 'வண்டி')} #${h.truck.code} • ` : ''}{x('Route', 'මාර්ගය', 'பாதை')} {h.route.code}</T></Row></View>
      <Card style={{ gap: 9 }}><T f="M8" s={16}>{x('What to put out', 'දාන්න ඕන දේ', 'எதை வைக்கலாம்')}</T><Row gap={6}><CircleCheck size={17} color={c.green} /><T f="I7" color={c.green}>{x('Accepted', 'දාන්න', 'ஏற்கப்படும்')}</T></Row>{examples(sorting[kind].yes)}<Row gap={6} style={{ marginTop: 3 }}><CircleX size={17} color={c.red} /><T f="I7" color={c.red}>{x('Not accepted', 'දාන්න එපා', 'ஏற்கப்படாது')}</T></Row>{examples(sorting[kind].no)}</Card>
      {regular && <><Card style={{ gap: 10 }}><T f="M8" s={16}>{x('Reminders', 'මතක් කිරීම්', 'நினைவூட்டல்கள்')}</T>
        <SwitchRow first icon={Moon} label={x('Night before', 'කලින් දවසේ රෑ', 'முந்தைய இரவு')} sub={`${dayName(lang, eve.getDay())} ${dayMonth(lang, eve)} • 8:00 PM`} on={alerts.night} set={(v) => setAlert('night', v)} />
        <SwitchRow icon={Sun} label={x('Morning alert', 'උදේ', 'காலை அறிவிப்பு')} sub={x('30 min before pickup', 'විනාඩි 30කට කලින්', '30 நிமிடம் முன்')} on={alerts.morning} set={(v) => setAlert('morning', v)} />
        <SwitchRow icon={Truck} label={x('Truck nearby', 'ට්‍රක් එක ළඟ වෙද්දී', 'வண்டி அருகில்')} sub={x(`When the truck is ${h.near_m} m away`, `මීටර් ${h.near_m}ක් දුර වෙද්දී`, `${h.near_m} மீ தொலைவில்`)} on={alerts.near} set={(v) => setAlert('near', v)} /></Card>
      <Btn disabled={past} icon={CalendarPlus} title={x('Add to Phone Calendar', 'කැලැන්ඩරයට දාන්න', 'நாட்காட்டியில் சேர்')} busy={busy === 'cal'} onPress={add} />
      <T s={12} center color={c.muted}>{x('The calendar gets the pickup reminders only. Truck alerts come from this app.', 'කැලැන්ඩරයට යන්නේ මතක් කිරීම් විතරයි. ට්‍රක් එකේ දැනුම්දීම් එන්නේ මේ ඇප් එකෙන්.', 'நாட்காட்டிக்கு நினைவூட்டல்கள் மட்டும். வண்டி அறிவிப்புகள் இந்தச் செயலியிலிருந்து வரும்.')}</T>
      </>}
    </Screen>
  )
}

import type { Waste } from '@cleenfleet/types'
import { clock } from '@cleenfleet/shared'
import { Card, Dot, Empty, Head, Label, Pills, Place, Row, Screen, T, Tag, useApp } from '@cleenfleet/ui'
import { Check, CircleAlert, History as Old, Trash2, Truck } from 'lucide-react-native'
import { useState } from 'react'
import { View } from 'react-native'
import { goBack } from '../lib/auth'
import { useResident, type PastPickup } from '../lib/data'
import { dayMonth, dayName, monthName } from '../lib/dates'
import { waste, wasteName, WASTES } from '../lib/looks'
import { areaText, dayKey, weekOf } from '../lib/parts'
export default function History() {
  const { x, c, lang } = useApp(), { history, home, reports } = useResident(), [k, setK] = useState<Waste | 'all'>('all'), got = history.filter((d) => d.status === 'collected'), month = dayKey(new Date()).slice(0, 7)
  const mon = dayKey(weekOf(new Date())[0]), prev = new Date(mon); prev.setDate(prev.getDate() - 7); const last = dayKey(prev), list = history.filter((d) => k === 'all' || d.waste === k)
  const groups: [string, PastPickup[]][] = [[x('This week', 'මේ සතිය', 'இந்த வாரம்'), list.filter((d) => d.date >= mon)], [x('Last week', 'ගිය සතිය', 'கடந்த வாரம்'), list.filter((d) => d.date < mon && d.date >= last)], [x('Earlier', 'කලින්', 'முன்னர்'), list.filter((d) => d.date < last)]]
  const stats: [typeof Check, string, string][] = [[Truck, String(got.filter((d) => d.date.startsWith(month)).length), `${x('Pickups', 'ගත්ත වාර', 'சேகரிப்பு')} (${monthName(lang, new Date())})`], [Check, history.length ? `${Math.round((got.length / history.length) * 100)}%` : '–', x('Collected', 'ගත්තා', 'சேகரித்தது')], [CircleAlert, String(history.length - got.length), x('Missed', 'මඟ හැරුණා', 'தவறியது')]]
  return (
    <Screen tab="profile" head={<Head title={x('Disposal History', 'කසළ ගත්ත ඉතිහාසය', 'சேகரிப்பு வரலாறு')} chip={<Place text={areaText(home.data!)} />} back={() => goBack('/profile')} />}>
      <Card><View style={{ flexDirection: 'row' }}>{stats.map(([Icon, v, t]) => <View key={t} style={{ flex: 1, alignItems: 'center', gap: 2 }}><Icon size={18} color={c.accent} /><T f="M8" s={18}>{v}</T><T s={12} center color={c.muted}>{t}</T></View>)}</View></Card>
      <Pills scroll items={[{ id: 'all', label: x('All', 'ඔක්කොම', 'அனைத்தும்') }, ...WASTES.map((id) => ({ id, label: wasteName(x, id, true) }))]} value={k} set={setK} />
      {!list.length && <Empty icon={Old} title={x('Nothing here yet', 'තාම මුකුත් නෑ', 'இன்னும் எதுவும் இல்லை')} text={x('Collections at your street show up here for four weeks.', 'ඔබේ පාරේ එකතු කිරීම් සති හතරක් පේනවා.', 'உங்கள் தெருவின் சேகரிப்புகள் நான்கு வாரம் காட்டப்படும்.')} />}
      {groups.filter(([, l]) => l.length).map(([title, l]) => <View key={title} style={{ gap: 8 }}><Label>{title}</Label><Card pad={0}>{l.map((d, i) => { const D = new Date(`${d.date}T12:00`), ok = d.status === 'collected', rep = !ok && reports.data?.find((r) => r.pickup_date === d.date); return <Row key={d.date} style={{ paddingHorizontal: 14, paddingVertical: 11, borderTopWidth: i ? 1 : 0, borderColor: c.line }}><Dot icon={waste[d.waste].icon ?? Trash2} tone={waste[d.waste].tone} size={36} /><View style={{ flex: 1 }}><T f="I7">{wasteName(x, d.waste, true)}</T><T s={12} color={c.muted}>{dayName(lang, D.getDay())} {dayMonth(lang, D)}{d.at ? ` • ${clock(d.at)}` : ''}{rep ? ` • #${rep.code}` : ''}</T></View><Tag tone={ok ? 'green' : 'red'} icon={ok ? Check : CircleAlert} text={ok ? x('Collected', 'ගත්තා', 'சேகரித்தது') : x('Missed', 'මඟ හැරුණා', 'தவறியது')} /></Row> })}</Card></View>)}
    </Screen>
  )
}

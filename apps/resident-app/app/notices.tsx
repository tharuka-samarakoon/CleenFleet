import type { Notice } from '@cleenfleet/types'
import type { Tone } from '@cleenfleet/shared'
import { clock, must } from '@cleenfleet/shared'
import { Btn, Card, db, Dot, Empty, Head, Label, Link, Row, Screen, Seg, T, useApp } from '@cleenfleet/ui'
import { router } from 'expo-router'
import { Bell, Calendar, CheckCheck, CircleCheck, CircleX, Megaphone, Settings, Timer, TriangleAlert, Truck, type LucideIcon } from 'lucide-react-native'
import { useState } from 'react'
import { View } from 'react-native'
import { goBack } from '../lib/auth'
import { noticeText, useResident } from '../lib/data'
import { daysTo, useWhen } from '../lib/parts'

type Group = 'pickups' | 'alerts' | 'reports'
const LOOK: Record<string, [LucideIcon, Tone, Group]> = { near: [Truck, 'green', 'pickups'], soon: [Timer, 'green', 'pickups'], started: [Truck, 'green', 'pickups'], schedule: [Calendar, 'blue', 'pickups'], delay: [TriangleAlert, 'amber', 'alerts'], announcement: [Megaphone, 'amber', 'alerts'], assigned: [Truck, 'blue', 'reports'], resolved: [CircleCheck, 'green', 'reports'], closed: [CircleX, 'grey', 'reports'] }
export default function Notices() {
  const { x, c, lang } = useApp(), { notices, unread, home } = useResident(), when = useWhen(), [k, setK] = useState<'all' | Group>('all'), all = notices.data ?? [], of = (n: Notice) => LOOK[n.kind]?.[2] ?? 'alerts', list = all.filter((n) => k === 'all' || of(n) === k), count = (g: Group) => all.filter((n) => of(n) === g).length
  const read = async (id?: string) => { let q = db.from('notifications').update({ read_at: new Date().toISOString() }).is('read_at', null); if (id) q = q.eq('id', id); await must(q).catch(() => {}); notices.reload() }
  const link = (n: Notice): [string, () => void] | null => (['near', 'soon', 'started', 'delay'].includes(n.kind) ? (home.data!.trip_id && daysTo(new Date(n.created_at)) === 0 ? [x('Track Live', 'සජීවීව බලන්න', 'நேரலை'), () => router.push(n.kind === 'near' ? '/near' : '/track')] : null) : n.kind === 'schedule' ? [x('View Schedule', 'දවස් බලන්න', 'அட்டவணை'), () => router.push('/schedule')] : n.data.complaint_id ? [x('View Report', 'පැමිණිල්ල බලන්න', 'புகாரைப் பார்'), () => router.push({ pathname: '/complaint/[id]', params: { id: n.data.complaint_id } })] : null)
  const ago = (t: string) => { const m = Math.round((Date.now() - new Date(t).getTime()) / 60000); return m < 60 ? `${Math.max(1, m)}m` : daysTo(new Date(t)) === 0 ? `${Math.round(m / 60)}h` : when(new Date(t)) }
  const item = (n: Notice) => { const [Icon, tone] = LOOK[n.kind] ?? [Bell, 'grey' as Tone], [a, b] = noticeText(lang, n), l = link(n), fresh = !n.read_at; return <Card key={n.id} label={a} onPress={() => { if (fresh) read(n.id); l?.[1]() }} style={fresh && { borderColor: '#86efac', borderWidth: 1.5 }}><View style={{ flexDirection: 'row', gap: 12 }}><Dot icon={Icon} tone={tone} size={40} /><View style={{ flex: 1, gap: 3 }}><Row gap={6}><T f="M7" s={15} style={{ flex: 1 }}>{a}</T><T s={12} color={c.muted} accessibilityLabel={clock(n.created_at)}>{ago(n.created_at)}</T>{fresh && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#16a34a' }} />}</Row>{b !== '' && <T s={13} color={c.muted}>{b}</T>}{l && <T f="I7" s={13} color={c.accent} style={{ marginTop: 3 }}>{l[0]} →</T>}</View></View></Card> }
  const today = list.filter((n) => daysTo(new Date(n.created_at)) === 0), old = list.filter((n) => daysTo(new Date(n.created_at)) !== 0)
  return (
    <Screen head={<Head title={x('Notifications', 'දැනුම්දීම්', 'அறிவிப்புகள்')} sub={x(`${unread} unread`, `නොකියවූ ${unread}`, `${unread} படிக்காதவை`)} back={() => goBack('/')} right={unread > 0 ? <Btn kind="soft" h={36} r={99} s={13} icon={CheckCheck} title={x('Mark all read', 'ඔක්කොම කියෙව්වා', 'அனைத்தும் படித்தது')} onPress={() => read()} /> : undefined} />}>
      <Seg items={[{ id: 'all', label: x('All', 'ඔක්කොම', 'அனைத்தும்'), n: all.length }, { id: 'pickups', label: x('Pickups', 'එකතු', 'சேகரிப்பு'), n: count('pickups') }, { id: 'alerts', label: x('Alerts', 'දැන්වීම්', 'எச்சரிக்கை'), n: count('alerts') }, { id: 'reports', label: x('Reports', 'පැමිණිලි', 'புகார்'), n: count('reports') }]} value={k} set={setK} />
      {!list.length && <Empty icon={Bell} title={x('Nothing new', 'අලුත් දෙයක් නෑ', 'புதிதாக எதுவும் இல்லை')} text={x('Truck alerts, timetable changes and report updates show up here.', 'ට්‍රක් එක, දවස් වෙනස්වීම්, පැමිණිලි ගැන මෙතන පේනවා.', 'வண்டி, அட்டவணை, புகார் தகவல்கள் இங்கே வரும்.')} />}
      {today.length > 0 && <Label>{x('Today', 'අද', 'இன்று')}</Label>}{today.map(item)}{old.length > 0 && <Label>{x('Earlier', 'කලින්', 'முன்னர்')}</Label>}{old.map(item)}
      <Link style={{ alignSelf: 'center', paddingVertical: 8 }} icon={Settings} title={x('Notification settings', 'දැනුම්දීම් සැකසුම්', 'அறிவிப்பு அமைப்புகள்')} onPress={() => router.push('/alerts')} />
    </Screen>
  )
}

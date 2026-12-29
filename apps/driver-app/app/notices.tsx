import { clock, dayMonth, must, type Tone } from '@cleenfleet/shared'
import type { Notice } from '@cleenfleet/types'
import { Card, db, Dot, Empty, Row, Screen, T, useApp } from '@cleenfleet/ui'
import { router } from 'expo-router'
import { Bell, CheckCheck, MapPin, Users, type LucideIcon } from 'lucide-react-native'
import { View } from 'react-native'
import { useDriver } from '../lib/data'
import { B, Bar } from '../lib/parts'

export default function Notices() {
  const { x, c, lang } = useApp(), d = useDriver(), list = d.w!.notices
  const text = (n: Notice): [LucideIcon, Tone, string, string, string] => n.kind === 'assigned' ? [MapPin, 'amber', x('Follow-up pickup', 'අමතර එකතු කිරීමක්', 'கூடுதல் சேகரிப்பு'), n.data.address ?? '', '/stops'] : n.kind === 'handover_ok' ? [Users, 'green', x('Handover approved', 'භාරදීම අනුමතයි', 'ஒப்படைப்பு அனுமதி'), `${x('Route', 'මාර්ගය', 'பாதை')} ${n.data.route}`, '/'] : n.kind === 'handover_no' ? [Users, 'red', x('Handover not approved', 'භාරදීමට අවසර නෑ', 'ஒப்படைப்பு அனுமதி இல்லை'), `${x('Route', 'මාර්ගය', 'பாதை')} ${n.data.route}`, '/handover'] : n.kind === 'route' ? [MapPin, 'green', x('You have a new route', 'ඔබට අලුත් මාර්ගයක්', 'உங்களுக்கு புதிய பாதை'), `${x('Route', 'මාර්ගය', 'பாதை')} ${n.data.route} · ${n.data.area}`, '/']: [Bell, 'grey', n.data.title ?? x('Message from the council', 'සභාවෙන් පණිවිඩයක්', 'சபையின் செய்தி'), n.data.body ?? '', '/']
  const read = async () => { await must(db.from('notifications').update({ read_at: new Date().toISOString() }).is('read_at', null)); await d.reload() }
  return (
    <Screen tab="home" head={<Bar title={x('Notifications', 'දැනුම්දීම්', 'அறிவிப்புகள்')} sub={x(`${d.unread} unread`, `නොකියවූ ${d.unread}`, `${d.unread} படிக்காதவை`)} />} dock={d.unread > 0 && <B kind="line" icon={CheckCheck} title={x('Mark all read', 'ඔක්කොම කියෙව්වා', 'அனைத்தும் படித்தது')} onPress={() => read().catch(() => {})} />}>
      {!list.length && <Empty icon={Bell} title={x('Nothing new', 'අලුත් දෙයක් නෑ', 'புதிதாக எதுவும் இல்லை')} text={x('Follow-up pickups and handover answers show up here.', 'අමතර වැඩ සහ භාරදීම් ගැන මෙතන පේනවා.', 'கூடுதல் பணிகள் இங்கே வரும்.')} />}
      {list.map((n) => { const [I, tone, a, b, to] = text(n); return <Card key={n.id} pad={13} label={a} onPress={() => router.push(to as '/')} style={!n.read_at && { borderColor: '#86efac', borderWidth: 1.5 }}><Row><Dot icon={I} tone={tone} size={40} /><View style={{ flex: 1 }}><T f="M7" s={15}>{a}</T>{b !== '' && <T s={13} color={c.muted}>{b}</T>}</View><T s={12} color={c.muted}>{new Date(n.created_at).toDateString() === new Date().toDateString() ? clock(n.created_at) : dayMonth(lang, n.created_at)}</T></Row></Card> })}
    </Screen>
  )
}

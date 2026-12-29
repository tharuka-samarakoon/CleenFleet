import { LANGS } from '@cleenfleet/shared'
import { Avatar, Card, Go, Link, Row, Screen, signOut, T, Tag, useApp } from '@cleenfleet/ui'
import { router } from 'expo-router'
import Constants from 'expo-constants'
import { Bell, CircleHelp, FileText, Globe, History, LogOut, MapPin, Pencil, Settings } from 'lucide-react-native'
import { Pressable, View } from 'react-native'
import { useResident } from '../lib/data'
import { areaText, Offline } from '../lib/parts'
import { leavePush } from '../lib/reminders'

export default function Profile() {
  const { x, c } = useApp(), { me, home, reports, history, userId } = useResident(), h = home.data!, p = me.data, open = reports.data?.filter((r) => ['open', 'assigned'].includes(r.status)).length ?? 0, n = reports.data?.length ?? 0
  const got = history.filter((d) => d.status === 'collected'), month = new Date().toISOString().slice(0, 7)
  const stats: [string, string][] = [[String(n), x('Reports Filed', 'පැමිණිලි', 'புகார்கள்')], [history.length ? `${Math.round((got.length / history.length) * 100)}%` : '–', x('Pickups Done', 'ගත්ත ප්‍රමාණය', 'சேகரித்தவை')], [String(got.filter((d) => d.date.startsWith(month)).length), x('This Month', 'මේ මාසේ', 'இம்மாதம்')]]
  const leave = async () => { await leavePush(userId).catch(() => {}); await signOut() }
  return (
    <Screen tab="profile" strip={<Offline />} head={<Row style={{ backgroundColor: c.card, borderBottomWidth: 1, borderColor: c.line, paddingHorizontal: 20, paddingVertical: 12 }}><T f="M8" s={24} accessibilityRole="header" style={{ flex: 1 }}>{x('Resident Profile', 'මගේ පැතිකඩ', 'குடியிருப்பாளர் சுயவிவரம்')}</T><Pressable accessibilityRole="button" accessibilityLabel={x('App Settings', 'සැකසුම්', 'அமைப்புகள்')} hitSlop={10} onPress={() => router.push('/settings')} style={{ padding: 6 }}><Settings size={21} color={c.ink} /></Pressable></Row>}>
      <Card style={{ gap: 14 }}><View style={{ flexDirection: 'row', gap: 14 }}><View style={{ alignItems: 'center' }}><Avatar name={p?.full_name ?? ''} path={p?.avatar_path} size={64} ring /><View style={{ marginTop: -12 }}><Tag line s={11} text={x('Eco Citizen', 'පරිසර මිතුරු', 'பசுமைக் குடி')} /></View></View>
        <View style={{ flex: 1, gap: 3 }}><T f="M8" s={20}>{p?.full_name}</T><Row gap={4}><MapPin size={14} color={c.accent} /><T s={13} color={c.muted}>{areaText(h)}</T></Row><T s={12} color={c.muted}>{x('Resident Member ID', 'සාමාජික අංකය', 'உறுப்பினர் எண்')}: CF-RES-{h.member_no}</T><Link s={13} icon={Pencil} title={x('Edit Profile', 'වෙනස් කරන්න', 'திருத்து')} onPress={() => router.push('/edit')} /></View></View>
        <View style={{ flexDirection: 'row', borderRadius: 12, backgroundColor: c.greenBg, paddingVertical: 12 }}>{stats.map(([v, k], i) => <View key={k} style={{ flex: 1, alignItems: 'center', borderLeftWidth: i ? 1 : 0, borderColor: c.line, paddingHorizontal: 4 }}><T f="M8" s={18}>{v}</T><T s={12} center color={c.muted}>{k}</T></View>)}</View></Card>
      <Card pad={0}><Go first icon={MapPin} title={x('My Registered Area', 'මගේ ප්‍රදේශය', 'என் பகுதி')} sub={`${h.route.area} - ${h.route.zone || h.stop.name}`} onPress={() => router.push('/area')} /><Go icon={History} title={x('Waste Disposal History', 'කසළ ගත්ත ඉතිහාසය', 'சேகரிப்பு வரலாறு')} sub={x('View past collections', 'කලින් එකතු කිරීම්', 'முந்தைய சேகரிப்புகள்')} onPress={() => router.push('/history')} /><Go icon={FileText} title={x('My Submitted Reports', 'මගේ පැමිණිලි', 'என் புகார்கள்')} sub={x(`${n} report${n === 1 ? '' : 's'} • ${open} active`, `පැමිණිලි ${n} • විසඳා නැති ${open}`, `${n} புகார்கள் • ${open} நிலுவை`)} onPress={() => router.dismissTo('/reports')} /></Card>
      <Card pad={0}><Go first icon={Bell} title={x('Notification Settings', 'දැනුම්දීම්', 'அறிவிப்பு அமைப்புகள்')} sub={x('Push alerts, ETAs, reminders', 'ට්‍රක් එක, මතක් කිරීම්', 'அறிவிப்பு, நினைவூட்டல்')} onPress={() => router.push('/alerts')} /><Go icon={Globe} title={x('App Language', 'භාෂාව', 'மொழி')} sub={LANGS.map(([, l]) => l).join(' • ')} onPress={() => router.push('/settings')} /><Go icon={CircleHelp} title={x('Help & Support', 'උදව්', 'உதவி')} sub={x('Municipal hotline, guides', 'සභා අංකය, උපදෙස්', 'சபை எண், வழிகாட்டி')} onPress={() => router.push('/help')} /></Card>
      <Card pad={0}><Go first icon={LogOut} color={c.red} title={x('Log Out', 'පිටවෙන්න', 'வெளியேறு')} onPress={leave} right={<View />} /></Card>
      <T s={12} center color={c.faint}>CleenFleet v{Constants.expoConfig?.version ?? '1.0.0'}</T>
    </Screen>
  )
}

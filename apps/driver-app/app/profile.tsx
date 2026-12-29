import { Card, isLocal, Row, Screen, T, useApp } from '@cleenfleet/ui'
import { router } from 'expo-router'
import { FlaskConical, IdCard, Phone, Settings, ShieldCheck, Users } from 'lucide-react-native'
import { View } from 'react-native'
import { useDriver } from '../lib/data'
import { B, Bar, Chip, Initials, Plain, Tap, useCall } from '../lib/parts'

export default function Profile() {
  const { x, c } = useApp(), d = useDriver(), { me, driver, council, stats, check } = d.w!, call = useCall()
  if (d.offline) return <Screen tab="profile" head={<Plain title={x('Driver profile · Offline', 'පැතිකඩ · සම්බන්ධ නෑ', 'சுயவிவரம் · இணைப்பில்லை')} sub={x('Offline mode', 'සම්බන්ධ නෑ', 'இணைப்பில்லை')} />}><Card style={{ gap: 6 }}><T f="M7" s={19}>{me.full_name}</T><T s={13} color={c.muted}>{driver.code} · {x('Profile details saved on this device.', 'විස්තර ෆෝන් එකේ සුරැකියි.', 'விவரங்கள் சேமிக்கப்பட்டுள்ளன.')}</T></Card><B title={x('Back to offline route', 'මාර්ගයට ආපහු', 'பாதைக்குத் திரும்பு')} onPress={() => router.dismissTo('/map')} /></Screen>
  const cell = (v: string, k: string) => <Card pad={12} style={{ flex: 1, alignItems: 'center' }}><T f="M8" s={20}>{v}</T><T s={12} color={c.muted}>{k}</T></Card>
  return (
    <Screen tab="profile" head={<Bar title={x('Driver profile', 'රියදුරු පැතිකඩ', 'ஓட்டுநர் சுயவிவரம்')} sub={council.name} chip={check?.status === 'passed' ? <Chip icon={ShieldCheck} text={x('Verified', 'තහවුරුයි', 'சரி')} /> : undefined} />}>
      <Card><Row gap={14}><Initials name={me.full_name} size={64} /><View style={{ flex: 1, gap: 3 }}><T f="M8" s={20}>{me.full_name}</T><T s={12} color={c.muted}>{x('Employee', 'සේවක', 'பணியாளர்')} {driver.code} · {x('since', 'සිට', 'முதல்')} {driver.since.slice(0, 4)}</T><Chip tone="blue" icon={IdCard} text={driver.licence} /></View></Row></Card>
      <Row>{cell(String(stats.shifts), x('Shifts', 'වාර', 'பணிகள்'))}{cell(stats.rating == null ? '–' : String(stats.rating), x('Rating', 'අගය', 'மதிப்பீடு'))}{cell(stats.on_time == null ? '–' : `${stats.on_time}%`, x('On-time', 'වෙලාවට', 'நேரத்தில்'))}</Row>
      <Tap icon={Settings} title={x('Driver settings', 'සැකසුම්', 'அமைப்புகள்')} sub={x('Voice, display, language', 'හඬ, තිරය, භාෂාව', 'குரல், திரை, மொழி')} onPress={() => router.push('/settings')} />
      <Tap icon={Phone} title={x('Call depot supervisor', 'අධීක්ෂකට කතා කරන්න', 'மேற்பார்வையாளரை அழை')} sub={council.hours ?? council.phone ?? undefined} onPress={call} />
      {d.active && <Tap icon={Users} title={x('Hand over the route', 'මාර්ගය භාරදෙන්න', 'பாதையை ஒப்படை')} sub={x('Ask for a replacement driver', 'වෙන රියදුරෙක් ඉල්ලන්න', 'மாற்று ஓட்டுநரைக் கேள்')} onPress={() => router.push('/handover')} />}
      {isLocal && <Tap icon={FlaskConical} title={x('Try a scenario', 'ආදර්ශ අවස්ථා', 'மாதிரி நிலைகள்')} sub={x('Demo on this computer only', 'මේ පරිගණකයේ විතරයි', 'இந்தக் கணினியில் மட்டும்')} onPress={() => router.push('/demo')} />}
    </Screen>
  )
}

import { Card, Dot, isLocal, Label, Map, Row, Screen, SwitchRow, T, toast, useAct, useApp } from '@cleenfleet/ui'
import { router } from 'expo-router'
import { CalendarClock, Clock, LocateFixed, User } from 'lucide-react-native'
import { View } from 'react-native'
import { useDriver } from '../lib/data'
import { askGps } from '../lib/gps'
import { B, Bar, Chip } from '../lib/parts'

export default function LocationPage() {
  const { x, c, t } = useApp(), d = useDriver(), [busy, act] = useAct()
  const go = () => act('gps', async () => { if (d.gps.demo || (await askGps())) router.dismissTo({ pathname: '/', params: { ready: '1' } }); else toast(x('Location is turned off for this app', 'මේ ඇප් එකට ස්ථානය අක්‍රියයි', 'இருப்பிடம் முடக்கப்பட்டுள்ளது'), undefined, x('Allow it in the phone settings', 'ෆෝන් සෙටින්ග්ස් වලින් දෙන්න', 'ஃபோன் அமைப்பில் அனுமதிக்கவும்'), true) })
  return (
    <Screen tab="home" head={<Bar to="/check" title={x('Allow truck location', 'ස්ථානයට අවසර', 'இருப்பிட அனுமதி')} sub={`${x('Step 3 of 3', 'පියවර 3/3', 'படி 3/3')} · ${x('Route', 'මාර්ගය', 'பாதை')} ${d.w!.route?.code}`} chip={<Chip tone="blue" icon={LocateFixed} text="GPS" />} />}
      dock={<><B icon={LocateFixed} title={x('Allow GPS & start shift', 'GPS දීලා අරඹන්න', 'GPS அனுமதித்துத் தொடங்கு')} busy={busy === 'gps'} onPress={go} /><B kind="plain" title={x("GPS isn't working", 'GPS වැඩ නෑ', 'GPS வேலை செய்யவில்லை')} onPress={() => router.push('/lost')} /></>}>
      <View style={{ height: 176, borderRadius: 16, overflow: 'hidden' }}><Map style={{ flex: 1 }} stops={d.stops} /></View>
      <Card style={{ gap: 10 }}><Label color={c.accent}>{x('Location permission', 'ස්ථාන අවසරය', 'இருப்பிட அனுமதி')}</Label><T f="M8" s={19}>{x('Share truck location', 'ට්‍රක් එකේ ස්ථානය පෙන්වන්න', 'வண்டியின் இருப்பிடத்தைப் பகிர்')}</T><T s={13} color={c.muted}>{x('Residents can see when the truck will reach them.', 'ට්‍රක් එක එන වෙලාව පදිංචිකරුවන්ට පේනවා.', 'வண்டி வரும் நேரத்தை மக்கள் பார்க்கலாம்.')}</T>
        {([[Clock, x('Position every 15 seconds', 'තත්පර 15කට සැරයක්', '15 விநாடிக்கு ஒருமுறை')], [CalendarClock, x('Only while you are on duty', 'රාජකාරියේදී විතරයි', 'பணியில் மட்டும்')], [User, x('Residents see the truck and your name', 'පදිංචිකරුවන්ට ට්‍රක් එකයි ඔබේ නමයි පේනවා', 'வண்டியும் உங்கள் பெயரும் தெரியும்')]] as const).map(([I, s]) => <Row key={s}><Dot icon={I} size={30} /><T f="I5" style={{ flex: 1 }}>{s}</T></Row>)}</Card>
      {isLocal && <Card><SwitchRow first go label={t('demoGps')} sub={x('Drives the route by itself on this computer', 'මේ පරිගණකයේ ට්‍රක් එක තනියම යනවා', 'இந்தக் கணினியில் தானாக ஓடும்')} on={d.gps.demo} set={d.gps.setDemo} /></Card>}
    </Screen>
  )
}

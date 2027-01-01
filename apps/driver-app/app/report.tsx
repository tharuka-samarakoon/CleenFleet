import type { Incident } from '@cleenfleet/types'
import { must } from '@cleenfleet/shared'
import { db, Dot, Card, Screen, Sheet, T, toast, useAct, useApp } from '@cleenfleet/ui'
import { router } from 'expo-router'
import { CloudRain, Phone, Radio, RefreshCw, Route, Send, Siren, Truck, WifiOff, X, type LucideIcon } from 'lucide-react-native'
import { useState } from 'react'
import { Linking } from 'react-native'
import { useDriver } from '../lib/data'
import { B, Bar, Chip, OffDuty, Plain, Tap } from '../lib/parts'

export default function Report() {
  const { x, c } = useApp(), d = useDriver(), [sos, setSos] = useState(false), [busy, act] = useAct(), r = d.w!.route
  if (!d.active) return <OffDuty tab="report" title={x('Report a delay', 'ප්‍රමාදයක් දන්වන්න', 'தாமதத்தை அறிவி')} text={x("Start duty to send a delay or breakdown update for today's route.", 'ප්‍රමාදයක් දන්වන්න රාජකාරිය අරඹන්න.', 'தாமதத்தை அறிவிக்க பணியைத் தொடங்கவும்.')} doneTitle={x('Shift ended', 'අද වැඩ ඉවරයි', 'பணி முடிந்தது')} doneText={x("Today's shift has already ended. Contact the depot supervisor if you need to report anything else.", 'අද වැඩ දැනටමත් අවසන්. තවත් දෙයක් දැන්වීමට ඩිපෝ අධීක්ෂක අමතන්න.', 'இன்றைய பணி முடிந்துவிட்டது. மேலும் தெரிவிக்க டிப்போ மேற்பார்வையாளரை அழைக்கவும்.')} />
  if (d.offline) return (
    <Screen tab="report" head={<Plain title={x('Report unavailable offline', 'දැන් යවන්න බෑ', 'இப்போது அனுப்ப முடியாது')} sub={x('Offline mode', 'සම්බන්ධ නෑ', 'இணைப்பில்லை')} />}>
      <Card style={{ gap: 8 }}><Dot icon={WifiOff} tone="amber" r={12} /><T f="M7" s={19}>{x("You're offline", 'සිග්නල් නෑ', 'இணைப்பில்லை')}</T><T s={13} color={c.muted}>{x('Reconnect before sending a delay or breakdown update.', 'යවන්න කලින් සම්බන්ධ වෙන්න.', 'அனுப்பும் முன் இணைக்கவும்.')}</T></Card>
      <B icon={RefreshCw} title={x('Reconnect', 'ආයෙ සම්බන්ධ වෙන්න', 'மீண்டும் இணை')} busy={busy === 're'} onPress={() => act('re', async () => { await d.reload() })} /><B kind="redline" icon={Phone} title={x('Emergency: call 119', 'හදිසි: 119', 'அவசரம்: 119')} onPress={() => Linking.openURL('tel:119')} />
    </Screen>
  )
  const rows: [Incident, LucideIcon, string, string][] = [['traffic', Route, x('Traffic', 'වාහන තදබදය', 'நெரிசல்'), x('Heavy traffic on the route', 'පාරේ තදබදයක්', 'பாதையில் கடும் நெரிசல்')], ['breakdown', Truck, x('Vehicle breakdown', 'ට්‍රක් දෝෂයක්', 'வண்டி பழுது'), x('Truck needs repair or support', 'අලුත්වැඩියා ඕනෑ', 'பழுதுபார்ப்பு தேவை')], ['roadblock', X, x('Road closed', 'පාර වහලා', 'சாலை மூடல்'), x('Diversion around a closed road', 'වෙන පාරකින් යනවා', 'மாற்றுப் பாதை')], ['weather', CloudRain, x('Weather', 'කාලගුණය', 'வானிலை'), x('Heavy rain or flooding', 'තද වැස්ස හෝ ගංවතුර', 'கனமழை அல்லது வெள்ளம்')]]
  return (
    <Screen tab="report" head={<Bar title={x('Report a delay', 'ප්‍රමාදයක් දන්වන්න', 'தாமதத்தை அறிவி')} sub={`${r!.code} · ${r!.ward}`} chip={<Chip icon={Radio} text={x('Live', 'සජීවී', 'நேரலை')} />} />} dock={<B kind="redline" icon={Siren} title={x('Emergency', 'හදිසි අවස්ථාවක්', 'அவசரநிலை')} onPress={() => setSos(true)} />}>
      <T f="M8" s={20}>{x('Why is the route delayed?', 'ප්‍රමාද ඇයි?', 'ஏன் தாமதம்?')}</T>
      {rows.map(([k, I, a, b]) => <Tap key={k} icon={I} title={a} sub={b} onPress={() => router.push({ pathname: '/delay', params: { kind: k } })} />)}
      <Sheet open={sos} close={() => setSos(false)} icon={Siren} tone="red" title={x('Emergency', 'හදිසි අවස්ථාවක්', 'அவசரநிலை')} sub={x('Accident, fire or someone is hurt', 'අනතුරක්, ගින්නක්, තුවාලයක්', 'விபத்து, தீ, காயம்')}>
        <B kind="red" h={64} icon={Phone} title={x('Call 119', '119 අමතන්න', '119 ஐ அழை')} onPress={() => Linking.openURL('tel:119')} />
        <B kind="redline" icon={Send} title={x('Tell the council', 'සභාවට දන්වන්න', 'சபைக்கு அறிவி')} busy={busy === 'sos'} onPress={() => act('sos', async () => { await must(db.rpc('report_incident', { p_kind: 'emergency', p_minutes: 60 })); setSos(false); toast(x('The council knows', 'සභාවට දැනුම් දුන්නා', 'சபைக்குத் தெரியும்')); await d.reload() })} />
        <B kind="plain" title={x('Back', 'ආපසු', 'பின்')} onPress={() => setSos(false)} />
      </Sheet>
    </Screen>
  )
}

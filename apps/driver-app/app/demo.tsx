import { Card, isLocal, Screen, SwitchRow, T, useApp } from '@cleenfleet/ui'
import { Redirect, router } from 'expo-router'
import { BatteryLow, FlaskConical, LocateOff, QrCode, Satellite, Users, Zap, type LucideIcon } from 'lucide-react-native'
import { useDriver } from '../lib/data'
import { B, Chip, LogoBar, Tap } from '../lib/parts'

/** Opens the rare pages by hand. Only on the demo server. */
export default function Demo() {
  const { x, c, t } = useApp(), d = useDriver()
  if (!isLocal) return <Redirect href="/" />
  const rows: [LucideIcon, string, string, string][] = [[LocateOff, x('GPS lost', 'GPS නැති වෙනවා', 'GPS இழப்பு'), x('Phone loses its signal', 'ෆෝන් එකේ සිග්නල් නෑ', 'சிக்னல் இல்லை'), '/lost'], [Satellite, x('Truck GPS unit', 'ට්‍රක් GPS', 'வண்டி GPS'), x('Fail-safe page', 'වෙනත් ක්‍රමය', 'மாற்று வழி'), '/unit'], [BatteryLow, x('Battery low', 'බැටරිය අඩුයි', 'பேட்டரி குறைவு'), x('Phone almost empty', 'ෆෝන් එක නිවෙන්න යනවා', 'ஃபோன் அணையப் போகிறது'), '/battery'], [QrCode, x('Dead phone', 'ෆෝන් එක නිවුණා', 'ஃபோன் அணைந்தது'), x('Manual check-in at depot', 'ඩිපෝවේ වාර්තා වෙනවා', 'டிப்போவில் பதிவு'), '/checkin'], [Users, x('Driver handover', 'මාර්ගය භාරදීම', 'ஒப்படைப்பு'), x('Another driver takes over', 'වෙන රියදුරෙක් ගන්නවා', 'வேறு ஓட்டுநர்'), '/handover']]
  return (
    <Screen tab="profile" head={<LogoBar chip={<Chip tone="blue" icon={FlaskConical} text={x('Demo', 'ආදර්ශය', 'மாதிரி')} />} />} dock={<B kind="plain" title={x('Back', 'ආපසු', 'பின்')} onPress={() => router.back()} />}>
      <T f="M8" s={22}>{x('Try a scenario', 'ආදර්ශ අවස්ථා', 'மாதிரி நிலைகள்')}</T><T s={13} color={c.muted}>{x('Open the pages a driver sees only when something goes wrong.', 'අවුලක් වුණාම විතරක් පේන පිටු බලන්න.', 'சிக்கல் வரும்போது மட்டும் தெரியும் பக்கங்கள்.')}</T>
      <Card><SwitchRow go first icon={Zap} label={t('demoGps')} sub={x('Drives the route by itself', 'ට්‍රක් එක තනියම යනවා', 'தானாக ஓடும்')} on={d.gps.demo} set={d.gps.setDemo} /></Card>
      {rows.map(([I, a, b, to]) => <Tap key={to} icon={I} title={a} sub={b} onPress={() => router.push(to as '/')} />)}
    </Screen>
  )
}

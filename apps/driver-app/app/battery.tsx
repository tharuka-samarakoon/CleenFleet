import { Card, Hero, Label, Ok, Row, Screen, T, toast, useApp } from '@cleenfleet/ui'
import { router } from 'expo-router'
import { BatteryLow, QrCode } from 'lucide-react-native'
import { View } from 'react-native'
import { useDriver } from '../lib/data'
import { B, Chip, LogoBar } from '../lib/parts'

export default function BatteryPage() {
  const { x, c } = useApp(), d = useDriver(), l = d.battery.level
  const critical = l != null && l <= 20 && !d.battery.charging
  const steps = [[x('Route saved on device', 'මාර්ගය ෆෝන් එකේ සුරැකියි', 'பாதை சேமிக்கப்பட்டது'), x('Done automatically', 'තනියම වුණා', 'தானாக')], [x('Plug into the truck charger', 'ට්‍රක් චාජරයට ගහන්න', 'சார்ஜரில் இணை'), x('Under the dashboard', 'ඩෑෂ්බෝඩ් එක යට', 'டாஷ்போர்டின் கீழ்')], [x('Turn on battery saver', 'බැටරි සේවර් දාන්න', 'பேட்டரி சேமிப்பை இயக்கு'), x('Sends the position once a minute', 'විනාඩියකට සැරයක් ස්ථානය යවනවා', 'நிமிடத்திற்கு ஒருமுறை')], [x('If the phone dies', 'ෆෝන් එක නිවුණොත්', 'ஃபோன் அணைந்தால்'), x('Use the depot QR check-in', 'ඩිපෝ QR එක පෙන්වන්න', 'டிப்போ QR பயன்படுத்து')]]
  return (
    <Screen tab="home" head={<LogoBar chip={<Chip tone="red" icon={BatteryLow} text={`${x('Battery', 'බැටරිය', 'பேட்டரி')} ${l ?? '–'}%`} />} />} dock={<><B kind="red" icon={BatteryLow} disabled={d.saving} title={d.saving ? x('Battery saver is on', 'බැටරි සේවර් දාලා', 'பேட்டரி சேமிப்பு இயங்குகிறது') : x('Activate battery saver mode', 'බැටරි සේවර් දාන්න', 'பேட்டரி சேமிப்பை இயக்கு')} onPress={() => { d.setSaving(true); toast(x('Battery saver is on', 'බැටරි සේවර් දැම්මා', 'பேட்டரி சேமிப்பு இயங்குகிறது')) }} /><B kind="plain" icon={QrCode} title={x('Open dead-phone check-in', 'QR එක බලන්න', 'QR ஐத் திற')} onPress={() => router.push('/checkin')} /></>}>
      <Hero tone="red" icon={BatteryLow} title={!critical ? x('Battery protection', 'බැටරි ආරක්ෂාව', 'பேட்டரி பாதுகாப்பு') : x('Phone battery critical', 'බැටරිය ගොඩක් අඩුයි', 'பேட்டரி மிகக் குறைவு')} text={!critical ? x('Use battery saver to extend your shift.', 'බැටරිය ඉතිරි කරගන්න සේවර් ක්‍රියාත්මක කරන්න.', 'மின்சாரத்தைச் சேமிக்க பேட்டரி சேமிப்பை இயக்கவும்.') : x(`${l}% left. Protect the route before the phone shuts down.`, `${l}% ඉතිරියි. ෆෝන් එක නිවෙන්න කලින් මේවා කරන්න.`, `${l}% மீதம். ஃபோன் அணையும் முன் செய்யவும்.`)} />
      <Card style={{ gap: 14 }}><Label color={c.accent}>{x('Emergency protocol', 'හදිසි පියවර', 'அவசர நடைமுறை')}</Label>{steps.map(([a, b], i) => <Row key={a}>{i === 0 || (i === 2 && d.saving) || (i === 1 && d.battery.charging) ? <Ok size={26} /> : <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: c.soft, alignItems: 'center', justifyContent: 'center' }}><T f="I7" s={12} color={c.accent}>{i + 1}</T></View>}<View style={{ flex: 1 }}><T f="I7">{a}</T><T s={12} color={c.muted}>{b}</T></View></Row>)}</Card>
    </Screen>
  )
}

import { dayMonth } from '@cleenfleet/shared'
import { art, Card, Screen, T, useApp } from '@cleenfleet/ui'
import { Phone } from 'lucide-react-native'
import { Image, View } from 'react-native'
import { useDriver } from '../lib/data'
import { B, Bar, Chip, Facts, useCall } from '../lib/parts'

export default function TruckPage() {
  const { x, c, lang } = useApp(), { w } = useDriver(), t = w!.truck, call = useCall(), day = (d: string | null) => (d ? dayMonth(lang, d, true) : '–')
  if (!t) return null
  return (
    <Screen tab="home" head={<Bar title={x('Truck details', 'ට්‍රක් විස්තර', 'வண்டி விவரம்')} sub={`${t.code} · ${w!.route!.code}`} chip={<Chip tone={t.status === 'ready' ? 'green' : 'red'} text={t.status === 'ready' ? x('Ready', 'සූදානම්', 'தயார்') : x('In repair', 'අලුත්වැඩියාවේ', 'பழுதில்')} />} />} dock={<B kind="line" icon={Phone} title={x('Call about a truck fault', 'ට්‍රක් දෝෂයක් කියන්න', 'வண்டிக் கோளாறைத் தெரிவி')} onPress={call} />}>
      <Card pad={12} style={{ gap: 12 }}><Image source={art.truck} style={{ width: '100%', height: 170, borderRadius: 12 }} resizeMode="cover" /><View><T f="M8" s={20}>{x('Truck', 'ට්‍රක්', 'வண்டி')} {t.code}</T><T s={13} color={c.muted}>{t.model}</T></View></Card>
      <Facts title={x('Vehicle', 'වාහනය', 'வாகனம்')} lines={[[x('Number plate', 'අංක තහඩුව', 'பதிவு எண்'), t.plate], [x('GPS', 'GPS', 'GPS'), x("This phone's GPS", 'මේ ෆෝන් එකේ GPS', 'இந்த ஃபோனின் GPS')], [x('Last service', 'අන්තිම සර්විස්', 'கடைசி சர்வீஸ்'), day(t.last_service)], [x('Next service', 'ඊළඟ සර්විස්', 'அடுத்த சர்வீஸ்'), day(t.next_service)]]} />
    </Screen>
  )
}

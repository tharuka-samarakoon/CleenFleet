import { Card, Dot, Note, Row, Screen, T, useApp } from '@cleenfleet/ui'
import { Phone, Satellite, Smartphone } from 'lucide-react-native'
import { View } from 'react-native'
import { useDriver } from '../lib/data'
import { B, Bar, Chip, Facts, useCall } from '../lib/parts'

/** The truck's own GPS unit is not part of this version, and the page says so. */
export default function Unit() {
  const { x, c } = useApp(), { w } = useDriver(), t = w!.truck!, call = useCall()
  return (
    <Screen tab="home" head={<Bar title={x('External GPS sync', 'ට්‍රක් GPS උපකරණය', 'வண்டி GPS கருவி')} sub={x('Fail-safe · phone GPS unavailable', 'ෆෝන් GPS නැති වෙලාවට', 'ஃபோன் GPS இல்லாதபோது')} chip={<Chip tone="grey" text={x('Not connected', 'සම්බන්ධ නෑ', 'இணைக்கப்படவில்லை')} />} />} dock={<B icon={Phone} title={x('Call depot supervisor', 'අධීක්ෂකට කතා කරන්න', 'மேற்பார்வையாளரை அழை')} onPress={call} />}>
      <Card style={{ alignItems: 'center', gap: 10 }}><Row gap={10}><Dot icon={Smartphone} size={56} /><Row gap={5}>{[0, 1, 2, 3, 4].map((i) => <View key={i} style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: c.dash }} />)}</Row><Dot icon={Satellite} size={56} tone="grey" /></Row><T f="M7" s={16} center>{x(`Truck ${t.code} onboard GPS unit`, `${t.code} ට්‍රක් එකේ GPS උපකරණය`, `${t.code} GPS கருவி`)}</T><T s={12} color={c.muted}>{t.plate}</T></Card>
      <Facts lines={[[x('Unit', 'උපකරණය', 'கருவி'), t.gps_unit ?? x('Not fitted', 'සවි කරලා නෑ', 'பொருத்தப்படவில்லை')], [x('Connection', 'සම්බන්ධතාව', 'இணைப்பு'), <Chip key="c" tone="grey" text={x('Not connected', 'සම්බන්ධ නෑ', 'இணைக்கப்படவில்லை')} />], [x('Source', 'මූලාශ්‍රය', 'மூலம்'), x("This phone's GPS", 'මේ ෆෝන් එකේ GPS', 'இந்த ஃபோனின் GPS')]]} />
      <Note text={x('Truck GPS units are not connected to CleenFleet yet. Keep marking stops by hand and tell the depot.', 'ට්‍රක් GPS උපකරණ තාම සම්බන්ධ කරලා නෑ. නැවතුම් අතින් සලකුණු කරලා ඩිපෝවට කියන්න.', 'வண்டி GPS கருவிகள் இன்னும் இணைக்கப்படவில்லை. நிறுத்தங்களைக் கையால் குறித்து டிப்போவுக்குச் சொல்லவும்.')} />
    </Screen>
  )
}

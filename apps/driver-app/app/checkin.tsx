import { Screen, T, useApp } from '@cleenfleet/ui'
import { Phone, TriangleAlert } from 'lucide-react-native'
import qrcode from 'qrcode-generator'
import { useMemo } from 'react'
import { View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { useDriver } from '../lib/data'
import { B, Bar, Chip, Facts, useCall } from '../lib/parts'

/** A code with driver, route and day, so the depot can record this shift by hand. */
export default function CheckIn() {
  const { x, c } = useApp(), d = useDriver(), { driver, route, truck } = d.w!, call = useCall(), now = new Date(), day = `${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`, code = `CF-${driver.code}-${route?.code ?? '0'}-${day}`, last = [...d.stops].reverse().find((s) => s.status && !s.queued)
  const [path, n] = useMemo(() => { const q = qrcode(0, 'M'); q.addData(code); q.make(); const m = q.getModuleCount(); let p = ''; for (let r = 0; r < m; r++) for (let k = 0; k < m; k++) if (q.isDark(r, k)) p += `M${k} ${r}h1v1h-1z`; return [p, m] as const }, [code])
  return (
    <Screen tab="home" head={<Bar title={x('Emergency check-in', 'හදිසි වාර්තාව', 'அவசரப் பதிவு')} sub={x('Dead phone · manual protocol', 'ෆෝන් එක නිවුණොත්', 'ஃபோன் அணைந்தால்')} chip={<Chip tone="red" icon={TriangleAlert} text={x('Emergency', 'හදිසි', 'அவசரம்')} />} />} dock={<B kind="red" icon={Phone} title={x('Emergency call depot supervisor', 'අධීක්ෂකට කතා කරන්න', 'மேற்பார்வையாளரை அழை')} onPress={call} />}>
      <T f="I7" s={15} center>{x('Show this code at the depot or to your supervisor', 'මේ කේතය ඩිපෝවේ හෝ අධීක්ෂකට පෙන්වන්න', 'இந்தக் குறியீட்டை டிப்போவில் காட்டவும்')}</T>
      <View style={{ alignSelf: 'center', backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: c.line, padding: 14 }}><Svg width={196} height={196} viewBox={`0 0 ${n} ${n}`} accessibilityLabel={code}><Path d={path} fill="#0f172a" /></Svg></View>
      <T f="M8" s={20} center>{code}</T><T s={12} center color={c.muted}>{x('Valid today', 'අදට විතරයි', 'இன்று மட்டும்')} · {route?.code} · {truck?.code}</T>
      <Facts lines={[[x('Last synced stop', 'අන්තිමට යැව්ව නැවතුම', 'கடைசியாக அனுப்பியது'), last ? `#${last.seq} · ${last.name}` : '–'], [x('Stops left', 'ඉතිරි නැවතුම්', 'மீத நிறுத்தங்கள்'), String(d.left)]]} />
    </Screen>
  )
}

import { Card, Field, Link, Screen, T, toast, useApp } from '@cleenfleet/ui'
import * as Local from 'expo-local-authentication'
import { router } from 'expo-router'
import { Fingerprint, IdCard, Lock } from 'lucide-react-native'
import { View } from 'react-native'
import { useDriver } from './data'
import { B, Chip, LogoBar } from './parts'

/** Once a day, before the dashboard opens. */
export function Verify() {
  const { x, c } = useApp(), d = useDriver()
  const go = (method: 'password' | 'fingerprint') => router.push({ pathname: '/face', params: { method } })
  const scan = async () => {
    const ready = await Promise.all([Local.hasHardwareAsync(), Local.isEnrolledAsync()]).catch(() => [false])
    if (!ready.every(Boolean)) return toast(x('No fingerprint set up on this phone', 'මේ ෆෝන් එකේ ඇඟිලි සලකුණක් නෑ', 'இந்த ஃபோனில் கைரேகை இல்லை'), undefined, x('Use your Employee ID instead', 'සේවක අංකය භාවිත කරන්න', 'பணியாளர் எண்ணைப் பயன்படுத்தவும்'), true)
    if ((await Local.authenticateAsync({ promptMessage: x("Verify it's you", 'ඔබ බව තහවුරු කරන්න', 'நீங்கள் என உறுதிசெய்க') })).success) go('fingerprint')
  }
  return (
    <Screen gap={14} head={<LogoBar chip={<Chip tone="blue" icon={Lock} text={x('Secure sign-in', 'ආරක්ෂිත පිවිසුම', 'பாதுகாப்பான உள்நுழைவு')} />} />} dock={<><B icon={Fingerprint} title={x('Scan fingerprint', 'ඇඟිලි සලකුණ', 'கைரேகையை ஸ்கேன் செய்')} onPress={scan} /><B kind="plain" title={x('Use employee ID & password instead', 'සේවක අංකය සහ මුරපදය භාවිත කරන්න', 'பணியாளர் எண், கடவுச்சொல் பயன்படுத்து')} onPress={() => go('password')} /></>}>
      <T f="M8" s={22} accessibilityRole="header">{x("Verify it's you", 'ඔබ බව තහවුරු කරන්න', 'நீங்கள் என உறுதிசெய்க')}</T>
      <Field label={x('Employee ID', 'සේවක අංකය', 'பணியாளர் எண்')} icon={IdCard} value={d.w!.driver.code} editable={false} ok />
      <Card pad={20} style={{ alignItems: 'center', gap: 12 }}><View style={{ width: 128, height: 128, borderRadius: 64, borderWidth: 2.5, borderStyle: 'dashed', borderColor: c.go, backgroundColor: c.soft, alignItems: 'center', justifyContent: 'center' }}><Fingerprint size={64} color={c.accent} /></View><T f="I7" s={16} center>{x('Place your thumb on the sensor', 'මාපට ඇඟිල්ල තියන්න', 'கட்டைவிரலை வைக்கவும்')}</T><T s={12} center color={c.muted}>{x('Step 1 of 2 · then a quick face photo', 'පියවර 1/2 · ඊට පස්සේ මුහුණේ ඡායාරූපයක්', 'படி 1/2 · பின்னர் முகப் படம்')}</T></Card>
      <Link style={{ alignSelf: 'center', paddingVertical: 6 }} s={13} title={x('Not you? Log out', 'ඔබ නෙවෙයිද? ඉවත් වෙන්න', 'நீங்கள் இல்லையா? வெளியேறு')} onPress={() => router.push('/settings')} />
    </Screen>
  )
}

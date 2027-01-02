import { driverEmail, isOffline } from '@cleenfleet/shared'
import { useState } from 'react'
import { db, useAct, Card, Field, Link, Note, Screen, T, toast, useApp } from '@cleenfleet/ui'
import * as Local from 'expo-local-authentication'
import { router } from 'expo-router'
import { Fingerprint, IdCard, Lock, TriangleAlert } from 'lucide-react-native'
import { View } from 'react-native'
import { useDriver } from './data'
import { B, Chip, LogoBar } from './parts'

/** Once a day, before the dashboard opens. */
export function Verify({ verified }: { verified: (method: 'password' | 'fingerprint') => void }) {
  const { x, c, t } = useApp(), d = useDriver(), rejected = d.w!.check?.status === 'failed'
  const [manual, setManual] = useState(false), [password, setPassword] = useState('')
  const [error, setError] = useState(''), [busy, act] = useAct()
  const confirm = () => act('password', async () => {
    if (!password || busy) return
    setError('')
    const { data, error } = await db.auth.signInWithPassword({
      email: driverEmail(d.w!.driver.code), password,
    })
    setPassword('')
    if (error || data.user?.id !== d.userId) {
      setError(error && isOffline(error) ? t('needSignal') : x('Incorrect password. Try again.', 'මුරපදය වැරදියි. නැවත උත්සාහ කරන්න.', 'கடவுச்சொல் தவறானது. மீண்டும் முயலவும்.'))
      return
    }
    verified('password')
  })
  const scan = () => act('scan', async () => {
    const ready = await Promise.all([Local.hasHardwareAsync(), Local.isEnrolledAsync()]).catch(() => [false])
    if (!ready.every(Boolean)) return toast(x('No fingerprint set up on this phone', 'මේ ෆෝන් එකේ ඇඟිලි සලකුණක් නෑ', 'இந்த ஃபோனில் கைரேகை இல்லை'), undefined, x('Use your Employee ID instead', 'සේවක අංකය භාවිත කරන්න', 'பணியாளர் எண்ணைப் பயன்படுத்தவும்'), true)
    if ((await Local.authenticateAsync({ disableDeviceFallback: true, promptMessage: x("Verify it's you", 'ඔබ බව තහවුරු කරන්න', 'நீங்கள் என உறுதிசெய்க') })).success) verified('fingerprint')
  })
  return (
    <Screen gap={14} head={<LogoBar chip={<Chip tone={rejected ? 'red' : 'blue'} icon={rejected ? TriangleAlert : Lock} text={rejected ? x('Check rejected', 'ප්‍රතික්ෂේපයි', 'நிராகரிக்கப்பட்டது') : x('Secure sign-in', 'ආරක්ෂිත පිවිසුම', 'பாதுகாப்பான உள்நுழைவு')} />} />} dock={manual ? <>
        <B icon={Lock} title={x('Verify password', 'මුරපදය තහවුරු කරන්න', 'கடவுச்சொல்லைச் சரிபார்')} busy={!!busy} disabled={!password} onPress={confirm} />
        <B kind="plain" disabled={!!busy} title={t('cancel')} onPress={() => { setPassword(''); setError(''); setManual(false) }} />
      </> : <><B busy={!!busy} icon={Fingerprint} title={x('Scan fingerprint', 'ඇඟිලි සලකුණ', 'கைரேகையை ஸ்கேன் செய்')} onPress={scan} /><B kind="plain" title={x('Use employee ID and password', 'සේවක අංකය සහ මුරපදය භාවිත කරන්න', 'பணியாளர் எண், கடவுச்சொல் பயன்படுத்து')} disabled={!!busy} onPress={() => setManual(true)} /></>}>
      <T f="M8" s={22} accessibilityRole="header">{x("Verify it's you", 'ඔබ බව තහවුරු කරන්න', 'நீங்கள் என உறுதிசெய்க')}</T>
      {rejected && <Note tone="red" icon={TriangleAlert} title={x('Previous check-in was rejected', 'පෙර තහවුරු කිරීම ප්‍රතික්ෂේප වුණා', 'முந்தைய சரிபார்ப்பு நிராகரிக்கப்பட்டது')} text={x('Your supervisor asked for a new face photo check-in before starting duty.', 'රාජකාරියට පෙර අලුත් ඡායාරූපයක් සමඟ නැවත තහවුරු කරන්න.', 'பணிக்கு முன் புதிய முகப் படத்துடன் மீண்டும் சரிபார்க்கவும்.')} />}
      <Field label={x('Employee ID', 'සේවක අංකය', 'பணியாளர் எண்')} icon={IdCard} value={d.w!.driver.code} editable={false} ok />
      {manual ? <Field label={t('password')} icon={Lock} secret value={password} onChangeText={setPassword} autoCapitalize="none" autoComplete="current-password" onSubmitEditing={confirm} error={error} /> :
      <Card pad={20} style={{ alignItems: 'center', gap: 12 }}><View style={{ width: 96, height: 96, alignItems: 'center', justifyContent: 'center' }}><Fingerprint size={64} color={c.accent} /></View><T f="I7" s={16} center>{x('Scan your fingerprint', 'මාපට ඇඟිල්ල තියන්න', 'கட்டைவிரலை வைக்கவும்')}</T><T s={12} center color={c.muted}>{x('Next, take a face photo', 'පියවර 1/2 · ඊට පස්සේ මුහුණේ ඡායාරූපයක්', 'படி 1/2 · பின்னர் முகப் படம்')}</T></Card>}
      <Link style={{ alignSelf: 'center', paddingVertical: 6 }} s={13} title={x('Not you? Log out', 'ඔබ නෙවෙයිද? ඉවත් වෙන්න', 'நீங்கள் இல்லையா? வெளியேறு')} onPress={() => router.push('/settings')} />
    </Screen>
  )
}

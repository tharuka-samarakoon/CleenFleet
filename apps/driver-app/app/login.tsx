import { driverEmail, isOffline } from '@cleenfleet/shared'
import { Brand, db, Field, Link, Note, Screen, T, Tag, useAct, useApp } from '@cleenfleet/ui'
import { router } from 'expo-router'
import { ArrowRight, IdCard, Lock, Truck } from 'lucide-react-native'
import { useState } from 'react'
import { View } from 'react-native'
import { B } from '../lib/parts'

/** The council creates driver accounts, so there is no sign-up here. */
export default function Login() {
  const { t, x, c } = useApp(), [code, setCode] = useState(''), [password, setPassword] = useState(''), [err, setErr] = useState(''), [busy, act] = useAct()
  const submit = () => act('in', async () => { setErr(''); const { error } = await db.auth.signInWithPassword({ email: driverEmail(code), password }); if (error) setErr(isOffline(error) ? t('needSignal') : x('Wrong Employee ID or password', 'සේවක අංකය හරි මුරපදය හරි වැරදියි', 'பணியாளர் எண் அல்லது கடவுச்சொல் தவறு')) })
  return (
    <Screen pad={24} gap={16}>
      <View style={{ alignItems: 'center', gap: 10, paddingTop: 36, paddingBottom: 12 }}><Brand /><Tag icon={Truck} text={x('DRIVER', 'රියදුරු', 'ஓட்டுநர்')} bg={c.soft} fg={c.accent} /><T f="M8" s={28} center accessibilityRole="header">{x('Driver Login', 'රියදුරු පිවිසුම', 'ஓட்டுநர் உள்நுழைவு')}</T><T s={15} center color={c.muted}>{x('Sign in to start your route for today', 'අද ගමන අරඹන්න ඇතුල් වෙන්න', 'இன்றைய பாதையைத் தொடங்க உள்நுழைக')}</T></View>
      <Field label={x('Employee ID', 'සේවක අංකය', 'பணியாளர் எண்')} icon={IdCard} value={code} onChangeText={setCode} autoCapitalize="characters" autoCorrect={false} placeholder="DR-204" />
      <Field label={t('password')} icon={Lock} secret value={password} onChangeText={setPassword} autoCapitalize="none" autoComplete="current-password" onSubmitEditing={submit} error={err} />
      <Link title={x('Forgot Password?', 'මුරපදය අමතකද?', 'கடவுச்சொல் மறந்ததா?')} line style={{ alignSelf: 'flex-end' }} onPress={() => router.push({ pathname: '/forgot', params: { code } })} />
      <B title={x('Log In', 'ඇතුල් වෙන්න', 'உள்நுழைக')} after={ArrowRight} busy={busy === 'in'} disabled={!code.trim() || !password} onPress={submit} />
      <View style={{ marginTop: 'auto', paddingTop: 16 }}><Note text={x('New driver? Accounts are created by your council. Ask your depot supervisor for your Employee ID.', 'අලුත් රියදුරෙක්ද? ගිණුම් හදන්නේ සභාව. සේවක අංකය ඩිපෝ අධීක්ෂකගෙන් ඉල්ලන්න.', 'புதிய ஓட்டுநரா? கணக்குகளை சபை உருவாக்கும். பணியாளர் எண்ணை மேற்பார்வையாளரிடம் கேளுங்கள்.')} /></View>
    </Screen>
  )
}

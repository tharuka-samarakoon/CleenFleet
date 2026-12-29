import AsyncStorage from '@react-native-async-storage/async-storage'
import { isOffline } from '@cleenfleet/shared'
import { Brand, Btn, db, Field, Link, Screen, T, useAct, useApp } from '@cleenfleet/ui'
import { Redirect, router } from 'expo-router'
import { ArrowRight, Lock, Mail } from 'lucide-react-native'
import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { Terms } from '../lib/auth'

export default function Login() {
  const { t, x, c } = useApp(), [email, setEmail] = useState(''), [password, setPassword] = useState(''), [err, setErr] = useState(''), [busy, act] = useAct()
  const submit = () => act('in', async () => {
    setErr('')
    const { error } = await db.auth.signInWithPassword({ email: email.trim(), password })
    if (error?.code === 'email_not_confirmed') { await db.auth.resend({ type: 'signup', email: email.trim() }); router.push({ pathname: '/verify', params: { email: email.trim() } }) }
    else if (error) setErr(isOffline(error) ? t('needSignal') : t('badLogin'))
  })
  // The welcome pages show once, on the first visit.
  const [first, setFirst] = useState<boolean | null>(null)
  useEffect(() => { AsyncStorage.getItem('cf.welcomed').then((v) => setFirst(!v)) }, [])
  if (first == null) return null
  if (first) return <Redirect href="/welcome" />
  return (
    <Screen pad={24} gap={16}>
      <View style={{ alignItems: 'center', gap: 10, paddingTop: 24, paddingBottom: 6 }}><Brand /><T f="M8" s={28} center accessibilityRole="header">{x('Welcome Back', 'ආයුබෝවන්', 'மீண்டும் வருக')}</T><T s={15} center color={c.muted}>{x('Log in to track your collection truck', 'කසළ ට්‍රක් එක බලන්න ඇතුල් වෙන්න', 'குப்பை வண்டியைக் கண்காணிக்க உள்நுழைக')}</T></View>
      <Field label={x('Email Address', 'ඊමේල් ලිපිනය', 'மின்னஞ்சல்')} icon={Mail} placeholder="you@example.com" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
      <Field label={t('password')} icon={Lock} secret value={password} onChangeText={setPassword} autoCapitalize="none" autoComplete="current-password" onSubmitEditing={submit} error={err} />
      <Link title={x('Forgot Password?', 'මුරපදය අමතකද?', 'கடவுச்சொல் மறந்ததா?')} line style={{ alignSelf: 'flex-end' }} onPress={() => router.push({ pathname: '/forgot', params: { email: email.trim() } })} />
      <Btn title={x('Log In', 'ඇතුල් වෙන්න', 'உள்நுழைக')} after={ArrowRight} busy={busy === 'in'} disabled={!email || !password} onPress={submit} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><View style={{ flex: 1, height: 1, backgroundColor: c.line }} /><T s={13} color={c.faint}>{x('or', 'නැත්නම්', 'அல்லது')}</T><View style={{ flex: 1, height: 1, backgroundColor: c.line }} /></View>
      <Btn kind="line" title={x('Create Account', 'ගිණුමක් හදන්න', 'கணக்கை உருவாக்கு')} onPress={() => router.push('/register')} />
      <View style={{ marginTop: 'auto', paddingTop: 16 }}><Terms lead={x('By logging in you agree to our', 'ඇතුල් වීමෙන් ඔබ එකඟ වන්නේ', 'உள்நுழைவதன் மூலம் ஏற்கிறீர்கள்:')} /></View>
    </Screen>
  )
}

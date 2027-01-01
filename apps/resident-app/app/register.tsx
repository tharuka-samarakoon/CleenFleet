import { Btn, db, isLocal, Field, Link, Screen, strong, T, useAct, useApp } from '@cleenfleet/ui'
import { router } from 'expo-router'
import { ArrowRight, Check, Lock, Mail, User } from 'lucide-react-native'
import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { goBack, RoundBack, Terms } from '../lib/auth'

export default function Register() {
  const { t, x, c } = useApp(), [f, set] = useState({ name: '', email: '', password: '', again: '' }), [yes, setYes] = useState(false), [busy, act] = useAct()
  const mailOk = /^\S+@\S+\.\S+$/.test(f.email.trim()), ready = f.name.trim() && mailOk && strong(f.password) && f.password === f.again && yes
  const [emailError, setEmailError] = useState('')
  const send = () => act('up', async () => {
    const email = f.email.trim().toLowerCase()
    // Verify ownership before collecting the address. New residents land on AreaPage.
    const { data, error } = await db.auth.signUp({ email, password: f.password, options: { data: { full_name: f.name.trim() } } })
    if (error?.code === 'user_already_exists' || error?.code === 'email_exists' || (!isLocal && data.user?.identities?.length === 0)) {
      setEmailError(x('This email already has an account. Log in instead.', 'මේ ඊමේල් එකට ගිණුමක් තියෙනවා. ඇතුල් වෙන්න.', 'இந்த மின்னஞ்சலுக்குக் கணக்கு உள்ளது. உள்நுழைக.'))
      return
    }
    if (error) throw error
    if (!data.session) router.push({ pathname: '/verify', params: { email } })
  })
  const has = <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 5, flexWrap: 'wrap' }}><T color={c.muted}>{x('Already have an account?', 'ගිණුමක් තියෙනවද?', 'கணக்கு உள்ளதா?')}</T><Link line title={x('Log in', 'ඇතුල් වෙන්න', 'உள்நுழைக')} onPress={() => router.dismissTo('/login')} /></View>
  return (
    <Screen pad={24} gap={16} dock={<><Btn title={x('Continue', 'ඉදිරියට', 'தொடரவும்')} after={ArrowRight} disabled={!ready || !!emailError} busy={busy === 'up'} onPress={send} />{has}</>}>
      <RoundBack onPress={() => goBack('/login')} />
      <T f="M8" s={26} accessibilityRole="header">{x('Create Account', 'ගිණුමක් හදමු', 'கணக்கை உருவாக்கு')}</T>
      <Field label={x('Full Name', 'සම්පූර්ණ නම', 'முழுப் பெயர்')} icon={User} value={f.name} onChangeText={(name) => set({ ...f, name })} autoComplete="name" maxLength={80} />
      <Field label={x('Email Address', 'ඊමේල් ලිපිනය', 'மின்னஞ்சல்')} icon={Mail} value={f.email} error={emailError} onChangeText={(email) => { setEmailError(''); set({ ...f, email }) }} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
      <Field label={t('password')} icon={Lock} secret value={f.password} onChangeText={(password) => set({ ...f, password })} autoCapitalize="none" autoComplete="new-password" hint={x('At least 8 characters with 1 number and 1 capital letter', 'අකුරු 8ක්වත්, ඉලක්කමක් සහ ලොකු ඉංග්‍රීසි අකුරක්', 'குறைந்தது 8 எழுத்துகள், 1 எண், 1 பெரிய எழுத்து')} />
      <Field label={x('Confirm Password', 'මුරපදය ආයෙ', 'கடவுச்சொல்லை உறுதிசெய்')} icon={Lock} secret placeholder={x('Re-enter password', 'ආයෙ ටයිප් කරන්න', 'மீண்டும் உள்ளிடவும்')} value={f.again} onChangeText={(again) => set({ ...f, again })} autoCapitalize="none" autoComplete="new-password" error={f.again && !f.password.startsWith(f.again) ? x('The passwords do not match', 'මුරපද දෙක සමාන නෑ', 'கடவுச்சொற்கள் பொருந்தவில்லை') : undefined} />
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}><Pressable accessibilityRole="checkbox" accessibilityLabel={x('I agree to the terms', 'මම එකඟයි', 'ஏற்கிறேன்')} accessibilityState={{ checked: yes }} hitSlop={12} onPress={() => setYes(!yes)} style={{ width: 22, height: 22, borderRadius: 6, borderWidth: yes ? 0 : 1.5, borderColor: c.faint, backgroundColor: yes ? c.brand : c.card, alignItems: 'center', justifyContent: 'center' }}>{yes && <Check size={15} strokeWidth={3} color={c.onBrand} />}</Pressable><View style={{ flex: 1 }}><Terms s={13} center={false} lead={x('I agree to the', 'මම එකඟයි:', 'நான் ஏற்கிறேன்:')} /></View></View>
    </Screen>
  )
}

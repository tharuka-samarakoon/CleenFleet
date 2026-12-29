import { Btn, db, Field, Link, Screen, strong, T, useAct, useApp } from '@cleenfleet/ui'
import { router } from 'expo-router'
import { ArrowRight, Check, Lock, Mail, User } from 'lucide-react-native'
import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { AreaForm, type Area } from '../lib/AreaForm'
import { draft, goBack, RoundBack, Steps, Terms } from '../lib/auth'

export default function Register() {
  const { t, x, c } = useApp(), [f, set] = useState({ ...draft, again: draft.password }), [step, setStep] = useState(1), [yes, setYes] = useState(false), [area, setArea] = useState<Area | null>(null), [busy, act] = useAct()
  const mailOk = /^\S+@\S+\.\S+$/.test(f.email.trim()), ready = f.name.trim() && mailOk && strong(f.password) && f.password === f.again && yes
  const next = () => { Object.assign(draft, { name: f.name.trim(), email: f.email.trim(), password: f.password }); setStep(2) }
  const send = () => act('up', async () => {
    const { data, error } = await db.auth.signUp({ email: draft.email, password: draft.password, options: { data: { full_name: draft.name, stop: area!.stop, address: area!.address, lat: area!.lat, lng: area!.lng } } })
    if (error) { if (error.code === 'user_already_exists') setStep(1); throw error.code === 'user_already_exists' ? new Error(x('This email already has an account. Log in instead.', 'මේ ඊමේල් එකට ගිණුමක් තියෙනවා. ඇතුල් වෙන්න.', 'இந்த மின்னஞ்சலுக்குக் கணக்கு உள்ளது. உள்நுழைக.')) : error }
    if (!data.session) router.push({ pathname: '/verify', params: { email: draft.email } }) // With email confirmation switched off the session starts at once.
  })
  const has = <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 5 }}><T color={c.muted}>{x('Already have an account?', 'ගිණුමක් තියෙනවද?', 'கணக்கு உள்ளதா?')}</T><Link line title={x('Log in', 'ඇතුල් වෙන්න', 'உள்நுழைக')} onPress={() => router.dismissTo('/login')} /></View>
  return (
    <Screen pad={24} gap={14} refresh={String(step)} dock={step === 1 ? <><Btn title={x('Continue', 'ඉදිරියට', 'தொடரவும்')} after={ArrowRight} disabled={!ready} onPress={next} />{has}</> : <Btn title={x('Continue', 'ඉදිරියට', 'தொடரவும்')} after={ArrowRight} disabled={!area} busy={busy === 'up'} onPress={send} />}>
      <RoundBack onPress={() => (step === 2 ? setStep(1) : goBack('/login'))} /><Steps at={step} />
      <T f="I7" s={12} color={c.accent} style={{ letterSpacing: 0.4 }}>{step === 1 ? x('STEP 1 OF 3 · YOUR DETAILS', 'පියවර 1 / 3 · ඔබේ විස්තර', 'படி 1 / 3 · உங்கள் விவரங்கள்') : x('STEP 2 OF 3 · YOUR AREA', 'පියවර 2 / 3 · ඔබේ ප්‍රදේශය', 'படி 2 / 3 · உங்கள் பகுதி')}</T>
      <View style={{ gap: 4 }}><T f="M8" s={28} accessibilityRole="header">{step === 1 ? x('Create Account', 'ගිණුමක් හදමු', 'கணக்கை உருவாக்கு') : x('My Collection Area', 'මගේ ප්‍රදේශය', 'என் சேகரிப்புப் பகுதி')}</T><T s={15} color={c.muted}>{step === 1 ? x('Join CleenFleet for a cleaner city.', 'පිරිසිදු නගරයකට CleenFleet එක්ක එකතු වෙන්න.', 'தூய்மையான நகருக்கு CleenFleet இல் இணையுங்கள்.') : x('So we show the right truck and the right days.', 'හරි ට්‍රක් එකයි හරි දවසුයි පෙන්නන්න.', 'சரியான வண்டியையும் நாட்களையும் காட்ட.')}</T></View>
      {step === 1 ? <>
        <Field label={x('Full Name', 'සම්පූර්ණ නම', 'முழுப் பெயர்')} icon={User} value={f.name} onChangeText={(name) => set({ ...f, name })} autoComplete="name" maxLength={80} />
        <Field label={x('Email Address', 'ඊමේල් ලිපිනය', 'மின்னஞ்சல்')} icon={Mail} value={f.email} onChangeText={(email) => set({ ...f, email })} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
        <Field label={t('password')} icon={Lock} secret value={f.password} onChangeText={(password) => set({ ...f, password })} autoCapitalize="none" autoComplete="new-password" hint={x('At least 8 characters with 1 number and 1 capital letter', 'අකුරු 8ක්වත්, ඉලක්කමක් සහ ලොකු ඉංග්‍රීසි අකුරක්', 'குறைந்தது 8 எழுத்துகள், 1 எண், 1 பெரிய எழுத்து')} />
        <Field label={x('Confirm Password', 'මුරපදය ආයෙ', 'கடவுச்சொல்லை உறுதிசெய்')} icon={Lock} secret placeholder={x('Re-enter password', 'ආයෙ ටයිප් කරන්න', 'மீண்டும் உள்ளிடவும்')} value={f.again} onChangeText={(again) => set({ ...f, again })} autoCapitalize="none" autoComplete="new-password" error={f.again && !f.password.startsWith(f.again) ? x('The passwords do not match', 'මුරපද දෙක සමාන නෑ', 'கடவுச்சொற்கள் பொருந்தவில்லை') : undefined} />
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}><Pressable accessibilityRole="checkbox" accessibilityLabel={x('I agree to the terms', 'මම එකඟයි', 'ஏற்கிறேன்')} accessibilityState={{ checked: yes }} hitSlop={12} onPress={() => setYes(!yes)} style={{ width: 22, height: 22, borderRadius: 6, borderWidth: yes ? 0 : 1.5, borderColor: c.faint, backgroundColor: yes ? c.brand : c.card, alignItems: 'center', justifyContent: 'center' }}>{yes && <Check size={15} strokeWidth={3} color={c.onBrand} />}</Pressable><View style={{ flex: 1 }}><Terms s={13} center={false} lead={x('I agree to the', 'මම එකඟයි:', 'நான் ஏற்கிறேன்:')} /></View></View>
      </> : <AreaForm set={setArea} />}
    </Screen>
  )
}

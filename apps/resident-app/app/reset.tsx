import { Btn, CodeBoxes, db, DemoCode, Field, Hero, holdSession, Link, Rules, Screen, strong, T, toast, useAct, useApp } from '@cleenfleet/ui'
import { useLocalSearchParams } from 'expo-router'
import { ArrowRight, Check, Lock, MailOpen } from 'lucide-react-native'
import { useEffect, useState } from 'react'
import { goBack, RoundBack, useWait } from '../lib/auth'

/** First the code from the email, then the new password. */
export default function Reset() {
  const { email = '' } = useLocalSearchParams<{ email: string }>(), { x, c } = useApp(), [code, setCode] = useState(''), [bad, setBad] = useState(false), [open, setOpen] = useState(false), [a, setA] = useState(''), [b, setB] = useState(''), [left, again] = useWait(), [n, setN] = useState(0), [busy, act] = useAct()
  // Leaving halfway signs out again, so an old password stays the only way in.
  useEffect(() => () => holdSession(false), [])
  const type = (v: string) => { setCode(v); setBad(false) }
  const check = () => act('code', async () => { holdSession(true); const { error } = await db.auth.verifyOtp({ email, token: code, type: 'recovery' }); if (!error) return setOpen(true); holdSession(false); if (error.code === 'otp_expired') setBad(true); else throw error })
  const save = () => act('save', async () => { const { error } = await db.auth.updateUser({ password: a }); if (error) throw error; toast(x('Password updated', 'මුරපදය වෙනස් කළා', 'கடவுச்சொல் மாற்றப்பட்டது')); holdSession(false) })
  const back = async () => { if (open) await db.auth.signOut(); goBack('/login') }
  if (!open) return (
    <Screen pad={24} gap={16}>
      <RoundBack onPress={back} />
      <Hero ring size={26} icon={MailOpen} title={x('Check your email', 'ඊමේල් එක බලන්න', 'மின்னஞ்சலைப் பார்க்கவும்')} text={`${x('Enter the 6-digit code we sent to', 'ඉලක්කම් 6ක කේතය යැව්වේ', '6 இலக்கக் குறியீடு அனுப்பப்பட்டது:')} ${email}`} />
      <CodeBoxes value={code} set={type} error={bad} />
      {bad && <T f="I6" s={13} center color={c.red} accessibilityRole="alert">{x('That code is wrong or too old.', 'කේතය වැරදියි, නැත්නම් පරණයි.', 'குறியீடு தவறு அல்லது காலாவதி.')}</T>}
      <DemoCode email={email} kind="recovery" use={type} n={n} />
      <Btn title={x('Continue', 'ඉදිරියට', 'தொடரவும்')} after={ArrowRight} disabled={code.length < 6} busy={busy === 'code'} onPress={check} />
      {left > 0 ? <T s={13} center color={c.muted}>{x('Resend code in', 'ආයෙ යවන්න තව', 'மீண்டும் அனுப்ப')} 00:{String(left).padStart(2, '0')}</T> : <Link style={{ alignSelf: 'center' }} line title={x('Resend', 'ආයෙ යවන්න', 'மீண்டும் அனுப்பு')} onPress={() => act('re', async () => { const { error } = await db.auth.resetPasswordForEmail(email); if (error) throw error; again(); setN(n + 1) })} />}
    </Screen>
  )
  return (
    <Screen pad={24} gap={16} dock={<Btn title={x('Update Password', 'මුරපදය වෙනස් කරන්න', 'கடவுச்சொல்லை மாற்று')} after={Check} disabled={!strong(a) || a !== b} busy={busy === 'save'} onPress={save} />}>
      <RoundBack onPress={back} />
      <Hero ring size={28} icon={Lock} title={x('Reset Password', 'අලුත් මුරපදයක්', 'கடவுச்சொல்லை மீட்டமை')} text={x('Create a new, strong password for your CleenFleet account.', 'ගිණුමට හොඳ අලුත් මුරපදයක් දාන්න.', 'கணக்கிற்கு வலுவான புதிய கடவுச்சொல்லை உருவாக்கவும்.')} />
      <Field label={x('New Password', 'අලුත් මුරපදය', 'புதிய கடவுச்சொல்')} icon={Lock} secret value={a} onChangeText={setA} autoCapitalize="none" autoComplete="new-password" />
      <Field label={x('Confirm New Password', 'ආයෙ දාන්න', 'உறுதிசெய்')} icon={Lock} secret value={b} onChangeText={setB} autoCapitalize="none" autoComplete="new-password" />
      <Rules items={[[x('At least 8 characters', 'අකුරු 8ක්වත්', 'குறைந்தது 8 எழுத்துகள்'), a.length >= 8], [x('Includes 1 number and 1 capital letter', 'ඉලක්කමක් සහ ලොකු ඉංග්‍රීසි අකුරක්', '1 எண், 1 பெரிய எழுத்து'), /\d/.test(a) && /[A-Z]/.test(a)], [a && a === b ? x('Both passwords match', 'මුරපද දෙක සමානයි', 'இரண்டும் பொருந்துகின்றன') : x('Both passwords match — not yet', 'මුරපද දෙක තාම සමාන නෑ', 'இரண்டும் இன்னும் பொருந்தவில்லை'), !!a && a === b]]} />
    </Screen>
  )
}

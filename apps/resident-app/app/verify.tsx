import { Btn, CodeBoxes, db, DemoCode, Draw, Head, Link, Row, Screen, T, toast, useAct, useApp } from '@cleenfleet/ui'
import { router, useLocalSearchParams } from 'expo-router'
import { ArrowRight, Clock, Pencil } from 'lucide-react-native'
import { useState } from 'react'
import { View } from 'react-native'
import { goBack, Terms, useWait } from '../lib/auth'

export default function Verify() {
  const { email = '' } = useLocalSearchParams<{ email: string }>(), { x, c } = useApp(), [code, setCode] = useState(''), [bad, setBad] = useState(false), [left, again] = useWait(), [n, setN] = useState(0), [busy, act] = useAct()
  const type = (v: string) => { setCode(v); setBad(false) }
  const check = () => act('ok', async () => { const { error } = await db.auth.verifyOtp({ email, token: code, type: 'signup' }); if (error?.code === 'otp_expired') setBad(true); else if (error) throw error })
  const resend = () => act('re', async () => { const { error } = await db.auth.resend({ type: 'signup', email }); if (error) throw error; again(); setN(n + 1); setCode(''); toast(x('A new code is on its way', 'අලුත් කේතයක් යැව්වා', 'புதிய குறியீடு அனுப்பப்பட்டது')) })
  return (
    <Screen bg={c.card} pad={24} gap={14} head={<Head center size={18} title={x('Verify Your Email', 'ඊමේල් එක තහවුරු කරන්න', 'மின்னஞ்சலை உறுதிசெய்')} back={() => goBack('/login')} right={<T f="I5" s={13} color={c.muted}>{x('Step 3 of 3', 'පියවර 3 / 3', 'படி 3 / 3')}</T>} />}>
      <View style={{ alignItems: 'center', gap: 6 }}><Draw name="mail" w={168} h={128} /><T f="M8" s={24} center>{x('Enter Verification Code', 'කේතය දාන්න', 'குறியீட்டை உள்ளிடவும்')}</T><T center color={c.muted}>{x('We sent a 6-digit verification code to', 'ඉලක්කම් 6ක කේතයක් යැව්වේ', '6 இலக்கக் குறியீடு அனுப்பப்பட்டது:')}</T><Row gap={12} style={{ flexWrap: 'wrap', justifyContent: 'center' }}><T f="I7" color={c.accent}>{email}</T><Link line icon={Pencil} title={x('Edit email', 'වෙනස් කරන්න', 'மாற்று')} onPress={() => goBack('/login')} /></Row></View>
      <CodeBoxes value={code} set={type} error={bad} />
      {bad && <T f="I6" s={13} center color={c.red} accessibilityRole="alert">{x('That code is wrong or too old.', 'කේතය වැරදියි, නැත්නම් පරණයි.', 'குறியீடு தவறு அல்லது காலாவதி.')}</T>}
      <View style={{ alignItems: 'center', gap: 4 }}>{left > 0 && <Row gap={6}><Clock size={15} color={c.muted} /><T s={13} color={c.muted}>{x('Resend code in', 'ආයෙ යවන්න තව', 'மீண்டும் அனுப்ப')} <T f="I7" s={13}>00:{String(left).padStart(2, '0')}</T></T></Row>}<Row gap={5}><T s={13} color={c.muted}>{x("Didn't receive the code?", 'කේතය ආවේ නැද්ද?', 'குறியீடு வரவில்லையா?')}</T>{left > 0 ? <T f="I6" s={13} color={c.faint}>{x('Resend', 'ආයෙ යවන්න', 'மீண்டும்')}</T> : <Link s={13} line title={x('Resend', 'ආයෙ යවන්න', 'மீண்டும்')} onPress={resend} />}</Row></View>
      <DemoCode email={email} kind="signup" use={type} n={n} />
      <Btn h={54} r={14} title={x('Verify & Create Account', 'තහවුරු කරලා ගිණුම හදන්න', 'உறுதிசெய்து கணக்கை உருவாக்கு')} after={ArrowRight} disabled={code.length < 6} busy={busy === 'ok'} onPress={check} />
      <Terms lead={x("By verifying, you agree to CleenFleet's", 'තහවුරු කිරීමෙන් ඔබ එකඟ වන්නේ', 'உறுதிசெய்வதன் மூலம் ஏற்கிறீர்கள்:')} />
    </Screen>
  )
}

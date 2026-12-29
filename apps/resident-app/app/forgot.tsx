import { Btn, db, Field, Hero, Link, Note, Screen, useAct, useApp } from '@cleenfleet/ui'
import { router, useLocalSearchParams } from 'expo-router'
import { ArrowLeft, KeyRound, Mail, Send } from 'lucide-react-native'
import { useState } from 'react'
import { View } from 'react-native'
import { goBack, RoundBack } from '../lib/auth'

export default function Forgot() {
  const p = useLocalSearchParams<{ email?: string }>(), { x } = useApp(), [email, setEmail] = useState(p.email ?? ''), [busy, act] = useAct(), ok = /^\S+@\S+\.\S+$/.test(email.trim())
  const send = () => act('go', async () => { const { error } = await db.auth.resetPasswordForEmail(email.trim()); if (error) throw error; router.push({ pathname: '/reset', params: { email: email.trim() } }) })
  return (
    <Screen pad={24} gap={16}>
      <RoundBack onPress={() => goBack('/login')} />
      <Hero ring size={28} icon={KeyRound} title={x('Forgot Password?', 'මුරපදය අමතකද?', 'கடவுச்சொல் மறந்ததா?')} text={x("Enter the email you registered with and we'll send you a code to reset your password.", 'ලියාපදිංචි වුණ ඊමේල් එක දාන්න. මුරපදය හදන්න කේතයක් එවන්නම්.', 'பதிவு செய்த மின்னஞ்சலை உள்ளிடவும்; கடவுச்சொல்லை மீட்டமைக்கக் குறியீடு அனுப்புவோம்.')} />
      <Field label={x('Email Address', 'ඊමේල් ලිපිනය', 'மின்னஞ்சல்')} icon={Mail} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" onSubmitEditing={() => ok && send()} />
      <Btn title={x('Send Reset Code', 'කේතය එවන්න', 'குறியீட்டை அனுப்பு')} after={Send} disabled={!ok} busy={busy === 'go'} onPress={send} />
      <Note text={x("Can't find the email? Check your spam folder. You can request a new code after 60 seconds.", 'ඊමේල් එක නැද්ද? Spam එකත් බලන්න. තත්පර 60කින් ආයෙ ඉල්ලන්න පුළුවන්.', 'மின்னஞ்சல் வரவில்லையா? Spam ஐப் பார்க்கவும். 60 விநாடிக்குப் பின் மீண்டும் கேட்கலாம்.')} />
      <View style={{ marginTop: 'auto', alignItems: 'center', paddingVertical: 12 }}><Link icon={ArrowLeft} title={x('Back to Log in', 'ආපහු', 'உள்நுழைவுக்குத் திரும்பு')} onPress={() => router.dismissTo('/login')} /></View>
    </Screen>
  )
}

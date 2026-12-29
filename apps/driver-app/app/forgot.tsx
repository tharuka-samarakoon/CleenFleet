import { must } from '@cleenfleet/shared'
import { db, Field, Hero, Link, Note, Screen, useAct, useApp } from '@cleenfleet/ui'
import { router, useLocalSearchParams } from 'expo-router'
import { ArrowLeft, CircleCheck, IdCard, KeyRound, Phone, Send } from 'lucide-react-native'
import { useState } from 'react'
import { View } from 'react-native'
import { B, goBack, RoundBack } from '../lib/parts'

/** Drivers have no mailbox in the system, so the council sets the new password. */
export default function Forgot() {
  const p = useLocalSearchParams<{ code?: string }>(), { x } = useApp(), [code, setCode] = useState(p.code ?? ''), [sent, setSent] = useState(false), [busy, act] = useAct()
  const send = () => act('go', async () => { const { error } = await db.rpc('ask_password', { p_code: code }); if (error) await must(Promise.reject(error)); setSent(true) })
  return (
    <Screen pad={24} gap={16}>
      <RoundBack onPress={() => goBack('/login')} />
      {sent ? <Hero ring tone="green" size={28} icon={CircleCheck} title={x('Request sent', 'ඉල්ලීම යැව්වා', 'கோரிக்கை அனுப்பப்பட்டது')} text={x('If this Employee ID is right, your council sees the request now. They will give you a new password.', 'සේවක අංකය හරි නම් සභාවට දැන් පේනවා. අලුත් මුරපදයක් දෙයි.', 'பணியாளர் எண் சரியெனில் சபைக்குத் தெரியும். புதிய கடவுச்சொல் தருவார்கள்.')} />
        : <><Hero ring size={28} icon={KeyRound} title={x('Forgot Password?', 'මුරපදය අමතකද?', 'கடவுச்சொல் மறந்ததா?')} text={x("Enter your Employee ID and we'll ask your council to set a new password for you.", 'සේවක අංකය දාන්න. අලුත් මුරපදයක් දෙන්න කියලා සභාවට කියන්නම්.', 'பணியாளர் எண்ணை உள்ளிடவும்; புதிய கடவுச்சொல் அமைக்க சபையிடம் கேட்போம்.')} />
          <Field label={x('Employee ID', 'සේවක අංකය', 'பணியாளர் எண்')} icon={IdCard} value={code} onChangeText={setCode} autoCapitalize="characters" autoCorrect={false} placeholder="DR-204" />
          <B title={x('Send Request', 'ඉල්ලීම යවන්න', 'கோரிக்கையை அனுப்பு')} after={Send} disabled={!code.trim()} busy={busy === 'go'} onPress={send} /></>}
      <Note icon={Phone} text={x('In a hurry? Call your depot supervisor to reset your password.', 'හදිසිද? ඩිපෝ අධීක්ෂකට කතා කරන්න.', 'அவசரமா? டிப்போ மேற்பார்வையாளரை அழைக்கவும்.')} />
      <View style={{ marginTop: 'auto', alignItems: 'center', paddingVertical: 12 }}><Link icon={ArrowLeft} title={x('Back to Log in', 'ආපහු', 'உள்நுழைவுக்குத் திரும்பு')} onPress={() => router.dismissTo('/')} /></View>
    </Screen>
  )
}

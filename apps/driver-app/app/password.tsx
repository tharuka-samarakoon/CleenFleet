import { db, Field, Hero, Rules, Screen, strong, toast, useAct, useApp } from '@cleenfleet/ui'
import { Check, Lock } from 'lucide-react-native'
import { useState } from 'react'
import { B, goBack, RoundBack } from '../lib/parts'

export default function Password() {
  const { x } = useApp(), [a, setA] = useState(''), [b, setB] = useState(''), [busy, act] = useAct()
  const save = () => act('save', async () => { const { error } = await db.auth.updateUser({ password: a }); if (error) throw error; toast(x('Password updated', 'මුරපදය වෙනස් කළා', 'கடவுச்சொல் மாற்றப்பட்டது')); goBack('/settings') })
  return (
    <Screen pad={24} gap={16} dock={<B title={x('Update Password', 'මුරපදය වෙනස් කරන්න', 'கடவுச்சொல்லை மாற்று')} after={Check} disabled={!strong(a) || a !== b} busy={busy === 'save'} onPress={save} />}>
      <RoundBack onPress={() => goBack('/settings')} />
      <Hero ring size={28} icon={Lock} title={x('Reset Password', 'අලුත් මුරපදයක්', 'கடவுச்சொல்லை மீட்டமை')} text={x('Create a new, strong password for your CleenFleet driver account.', 'රියදුරු ගිණුමට හොඳ අලුත් මුරපදයක් දාන්න.', 'ஓட்டுநர் கணக்கிற்கு வலுவான புதிய கடவுச்சொல்.')} />
      <Field label={x('New Password', 'අලුත් මුරපදය', 'புதிய கடவுச்சொல்')} icon={Lock} secret value={a} onChangeText={setA} autoCapitalize="none" autoComplete="new-password" />
      <Field label={x('Confirm New Password', 'ආයෙ දාන්න', 'உறுதிசெய்')} icon={Lock} secret value={b} onChangeText={setB} autoCapitalize="none" autoComplete="new-password" />
      <Rules items={[[x('At least 8 characters', 'අකුරු 8ක්වත්', 'குறைந்தது 8 எழுத்துகள்'), a.length >= 8], [x('Includes 1 number and 1 capital letter', 'ඉලක්කමක් සහ ලොකු ඉංග්‍රීසි අකුරක්', '1 எண், 1 பெரிய எழுத்து'), /\d/.test(a) && /[A-Z]/.test(a)], [a && a === b ? x('Both passwords match', 'මුරපද දෙක සමානයි', 'இரண்டும் பொருந்துகின்றன') : x('Both passwords match — not yet', 'මුරපද දෙක තාම සමාන නෑ', 'இரண்டும் இன்னும் பொருந்தவில்லை'), !!a && a === b]]} />
    </Screen>
  )
}

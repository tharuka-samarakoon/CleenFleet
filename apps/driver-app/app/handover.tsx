import { clock, must } from '@cleenfleet/shared'
import { db, Hero, Label, Map, Note, Pills, Screen, useAct, useApp } from '@cleenfleet/ui'
import { router } from 'expo-router'
import { CircleX, Clock, Phone, Users } from 'lucide-react-native'
import { useState } from 'react'
import { View } from 'react-native'
import { useDriver } from '../lib/data'
import { B, Bar, Chip, Facts, useCall } from '../lib/parts'

/** Ask the council to give this running route to another driver. */
export default function HandoverPage() {
  const { x } = useApp(), d = useDriver(), h = d.w!.handover, mine = h && h.from_driver === d.userId ? h : null, [why, setWhy] = useState<'phone' | 'health' | 'hours'>('phone'), [again, setAgain] = useState(false), [busy, act] = useAct(), call = useCall()
  const WHY = { phone: 'Phone not working', health: 'Driver unwell', hours: 'Duty hours finished' }, sub = `${d.w!.truck?.code} · ${d.w!.route?.code}`
  const send = () => act('go', async () => { await must(db.rpc('ask_handover', { p_reason: WHY[why] })); setAgain(false); await d.reload() })
  if (mine && mine.status !== 'approved' && !(again && mine.status === 'rejected')) { const no = mine.status === 'rejected'; return (
    <Screen tab="home" head={<Bar title={x('Driver handover', 'මාර්ගය භාරදීම', 'ஓட்டுநர் ஒப்படைப்பு')} sub={sub} chip={<Chip tone={no ? 'red' : 'blue'} text={no ? x('Not approved', 'අවසර නෑ', 'அனுமதி இல்லை') : x('Review', 'බලනවා', 'பரிசீலனை')} />} />} dock={<>{no && <B icon={Users} title={x('Ask again', 'ආයෙ ඉල්ලන්න', 'மீண்டும் கேள்')} onPress={() => setAgain(true)} />}<B kind={no ? 'plain' : 'main'} icon={Phone} title={x('Call depot supervisor', 'අධීක්ෂකට කතා කරන්න', 'மேற்பார்வையாளரை அழை')} onPress={call} /></>}>
      <Hero tone={no ? 'red' : 'blue'} icon={no ? CircleX : Clock} title={no ? x('Please continue the route', 'ගමන දිගටම යන්න', 'பாதையைத் தொடரவும்') : x('Waiting for the council', 'සභාවේ අවසරය එනකල්', 'சபைக்காகக் காத்திருக்கிறது')} text={no ? x('The council did not approve the handover.', 'සභාව අවසර දුන්නේ නෑ.', 'சபை அனுமதிக்கவில்லை.') : x('Stay with the truck until the next driver is approved.', 'ඊළඟ රියදුරු එනකල් ට්‍රක් එක ළඟ ඉන්න.', 'அடுத்த ஓட்டுநர் வரும் வரை வண்டியுடன் இருங்கள்.')} />
      <Facts title={x('Handover request', 'ඉල්ලීම', 'கோரிக்கை')} lines={[[x('Number', 'අංකය', 'எண்'), mine.code], [x('Reason', 'හේතුව', 'காரணம்'), mine.reason], [x('Asked at', 'ඉල්ලුවේ', 'கேட்ட நேரம்'), clock(mine.created_at)]]} />
    </Screen>) }
  return (
    <Screen tab="home" head={<Bar title={x('Hand over the route', 'මාර්ගය භාරදෙන්න', 'பாதையை ஒப்படை')} sub={sub} chip={<Chip tone="amber" icon={Clock} text={x('Request', 'ඉල්ලීම', 'கோரிக்கை')} />} />} dock={<B icon={Users} title={x('Ask council for a handover', 'සභාවෙන් ඉල්ලන්න', 'சபையிடம் கேள்')} busy={busy === 'go'} onPress={send} />}>
      <View style={{ height: 160, borderRadius: 16, overflow: 'hidden' }}><Map style={{ flex: 1 }} stops={d.stops} truck={d.gps.at} /></View>
      <Note tone="amber" icon={Users} title={x('Another driver can finish this route', 'වෙන රියදුරෙක්ට ඉවර කරන්න පුළුවන්', 'வேறு ஓட்டுநர் முடிக்கலாம்')} text={x(`${d.left} stops are left. Residents keep their live ETA.`, `නැවතුම් ${d.left}ක් ඉතිරියි. පදිංචිකරුවන්ට වෙලාව දිගටම පේනවා.`, `${d.left} நிறுத்தங்கள் மீதம்.`)} />
      <Label>{x('Why?', 'ඇයි?', 'ஏன்?')}</Label>
      <Pills value={why} set={setWhy} items={[{ id: 'phone', label: x('Phone not working', 'ෆෝන් එක වැඩ නෑ', 'ஃபோன் வேலை செய்யவில்லை') }, { id: 'health', label: x('I feel unwell', 'මට අසනීපයි', 'உடல்நிலை சரியில்லை') }, { id: 'hours', label: x('My hours are over', 'වැඩ වෙලාව ඉවරයි', 'பணி நேரம் முடிந்தது') }]} />
      <B kind="plain" title={x('Back', 'ආපසු', 'பின்')} onPress={() => router.back()} />
    </Screen>
  )
}

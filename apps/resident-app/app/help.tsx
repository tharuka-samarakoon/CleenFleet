import { Card, Dot, Head, Label, Screen, Field, T, toast, useApp } from '@cleenfleet/ui'
import { router } from 'expo-router'
import { ChevronDown, ChevronUp, FileText, Flag, Mail, Phone, Search, type LucideIcon } from 'lucide-react-native'
import { useState } from 'react'
import { Linking, Pressable, View } from 'react-native'
import { goBack } from '../lib/auth'
import { useResident } from '../lib/data'
export default function Help() {
  const { x, c } = useApp(), { home } = useResident(), k = home.data!.council, [q, setQ] = useState(''), [open, setOpen] = useState(0)
  const go = (url: string | null) => (url ? Linking.openURL(url).catch(() => toast(url.replace(/^\w+:/, '').split('?')[0])) : toast(x('Your council has not added this yet', 'සභාව තාම මේක දාලා නෑ', 'சபை இதை இன்னும் சேர்க்கவில்லை')))
  const contact: [LucideIcon, string, string, () => void][] = [
    [Phone, x('Call Ward Office', 'සභාවට කතා කරන්න', 'அலுவலகத்தை அழை'), k.hours ?? k.phone ?? '', () => go(k.phone && `tel:${k.phone.replace(/\s/g, '')}`)],
    [FileText, x('Ask About a Report', 'පැමිණිල්ලක් ගැන', 'புகார் பற்றி'), x('See its status', 'තත්ත්වය බලන්න', 'நிலையைப் பார்'), () => router.dismissTo('/reports')],
    [Mail, x('Email Support', 'ඊමේල් කරන්න', 'மின்னஞ்சல்'), k.email ?? '', () => go(k.email && `mailto:${k.email}`)],
    [Flag, x('Report App Problem', 'ඇප් එකේ ප්‍රශ්නයක්', 'செயலிப் பிரச்சினை'), x('Send a screenshot', 'තිර රුවක් එවන්න', 'திரைப்படம் அனுப்பு'), () => go(k.email && `mailto:${k.email}?subject=CleenFleet%20app%20problem`)],
  ]
  const faq: [string, string][] = [
    [x("Why didn't the truck come today?", 'අද ට්‍රක් එක ආවේ නැත්තේ ඇයි?', 'இன்று வண்டி ஏன் வரவில்லை?'), x('Trucks can be delayed by traffic or breakdowns. If it has not arrived by the end of your time window, tap Report Issue and your ward supervisor can send a backup truck.', 'තදබදය හෝ කැඩීම් නිසා ප්‍රමාද වෙන්න පුළුවන්. වේලාව ඉවර වෙනකම් ආවේ නැත්නම් පැමිණිල්ලක් කරන්න.', 'நெரிசல் அல்லது பழுதால் தாமதமாகலாம். நேரம் முடிந்தும் வராவிட்டால் புகாரளிக்கவும்.')],
    [x('How do I change my collection area?', 'ප්‍රදේශය වෙනස් කරන්නේ කොහොමද?', 'பகுதியை எப்படி மாற்றுவது?'), x('Open Profile, then My Registered Area. Choose your ward and street and save.', 'පැතිකඩ → මගේ ප්‍රදේශය. වාට්ටුවයි පාරයි තෝරලා සුරකින්න.', 'சுயவிவரம் → என் பகுதி. வட்டாரம், தெருவைத் தேர்ந்து சேமிக்கவும்.')],
    [x('What goes in Wet & Organic waste?', 'දිරන කසළ වලට මොනවද දාන්නේ?', 'ஈரக் கழிவில் என்ன போடலாம்?'), x('Food scraps, fruit and vegetable peels, garden leaves, tea and coffee grounds. No plastic bags.', 'ඉතිරි ආහාර, ලෙලි, කොළ, තේ රොඩු. පොලිතින් එපා.', 'உணவு மீதி, தோல்கள், இலைகள், தேயிலை. பாலித்தீன் வேண்டாம்.')],
    [x('Is my location shared with anyone?', 'මගේ තැන වෙන අයට පේනවද?', 'என் இருப்பிடம் பகிரப்படுமா?'), x('Your home pin is seen by your council only. Other residents never see it.', 'ගෙදර තැන පේන්නේ සභාවට විතරයි.', 'உங்கள் வீட்டு இடம் சபைக்கு மட்டுமே தெரியும்.')],
  ]
  const found = faq.map((f, i) => ({ f, i })).filter(({ f }) => !q || f.join(' ').toLowerCase().includes(q.toLowerCase()))
  return (
    <Screen tab="profile" head={<Head title={x('Help & Support', 'උදව්', 'உதவி')} back={() => goBack('/profile')} />}>
      <Field icon={Search} placeholder={x('Search help articles', 'උදව් හොයන්න', 'உதவியைத் தேடு')} value={q} onChangeText={setQ} />
      {!q && <><Label>{x('Contact us', 'අමතන්න', 'தொடர்பு')}</Label>{[contact.slice(0, 2), contact.slice(2)].map((r, i) => <View key={i} style={{ flexDirection: 'row', gap: 10 }}>{r.map(([Icon, a, b, run]) => <Card key={a} pad={12} label={a} onPress={run} style={{ flex: 1, gap: 5 }}><Dot icon={Icon} size={36} /><T f="M7">{a}</T><T s={12} numberOfLines={1} color={c.muted}>{b}</T></Card>)}</View>)}</>}
      <Label>{x('Frequently asked', 'නිතර අහන දේවල්', 'அடிக்கடி கேட்பவை')}</Label>
      {found.length ? <Card pad={0}>{found.map(({ f: [a, b], i }, n) => { const on = open === i || !!q; return <Pressable key={a} accessibilityRole="button" accessibilityState={{ expanded: on }} onPress={() => setOpen(on ? -1 : i)} style={{ padding: 14, gap: 6, borderTopWidth: n ? 1 : 0, borderColor: c.line }}><View style={{ flexDirection: 'row', gap: 8 }}><T f="I7" style={{ flex: 1 }}>{a}</T>{on ? <ChevronUp size={17} color={c.muted} /> : <ChevronDown size={17} color={c.muted} />}</View>{on && <T s={13} color={c.muted}>{b}</T>}</Pressable> })}</Card> : <T center color={c.muted} style={{ paddingVertical: 20 }}>{x('Nothing found. Call or email the council.', 'හමු වුණේ නෑ. සභාවට කතා කරන්න.', 'எதுவும் இல்லை. சபையை அழைக்கவும்.')}</T>}
    </Screen>
  )
}

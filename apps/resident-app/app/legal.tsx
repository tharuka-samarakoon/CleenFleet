import { Card, Head, Screen, T, useApp } from '@cleenfleet/ui'
import { goBack } from '../lib/auth'
export default function Legal() {
  const { x, c } = useApp()
  const parts: [string, string][] = [
    [x('What we keep', 'අපි තියාගන්නේ', 'நாங்கள் வைத்திருப்பவை'), x('Your name, email, phone number if you add it, your street and home pin, and the reports you send.', 'නම, ඊමේල්, දුන්නොත් දුරකථන අංකය, පාර සහ ගෙදර තැන, එවන පැමිණිලි.', 'பெயர், மின்னஞ்சல், தொலைபேசி (சேர்த்தால்), தெரு, வீட்டு இடம், நீங்கள் அனுப்பும் புகார்கள்.')],
    [x('Who sees it', 'බලන්න පුළුවන් අය', 'யார் பார்க்கலாம்'), x('Your council, and the crew sent to fix a report. Other residents never see it.', 'ඔබේ සභාවට සහ පැමිණිල්ල විසඳන කණ්ඩායමට විතරයි. වෙන පදිංචිකරුවන්ට පේන්නේ නෑ.', 'உங்கள் சபையும் புகாரைத் தீர்க்கும் குழுவும் மட்டும். பிற குடியிருப்பாளர்கள் பார்க்க முடியாது.')],
    [x('Truck location', 'ට්‍රක් එකේ තැන', 'வண்டியின் இடம்'), x('Shown only while a route is running, and removed when it ends.', 'මාර්ගය යනකොට විතරයි පේන්නේ. ඉවර වුණාම මැකෙනවා.', 'பாதை நடக்கும்போது மட்டும் காட்டப்படும்; முடிந்ததும் நீக்கப்படும்.')],
    [x('Using the service', 'සේවාව පාවිච්චි කිරීම', 'சேவையைப் பயன்படுத்துதல்'), x('Report real problems only. Arrival times are estimates and can change with traffic.', 'ඇත්ත ප්‍රශ්න විතරක් කියන්න. එන වේලාව ආසන්න ගණනක්.', 'உண்மையான பிரச்சினைகளை மட்டும் புகாரளிக்கவும். வரும் நேரம் தோராயமானது.')],
    [x('Removing your account', 'ගිණුම අයින් කරන්න', 'கணக்கை நீக்க'), x('Ask your council from Help & Support.', 'උදව් පිටුවෙන් සභාවට කියන්න.', 'உதவிப் பக்கத்தில் சபையிடம் கேளுங்கள்.')],
  ]
  return <Screen head={<Head title={x('Privacy & Terms', 'පෞද්ගලිකත්වය සහ කොන්දේසි', 'தனியுரிமை, விதிமுறைகள்')} back={() => goBack('/')} />}>{parts.map(([a, b]) => <Card key={a} style={{ gap: 4 }}><T f="M7" s={16}>{a}</T><T h={21} color={c.muted}>{b}</T></Card>)}<T s={12} center color={c.faint}>{x('Student project draft. The council should approve the final text.', 'මෙය සිසු ව්‍යාපෘති කෙටුම්පතකි.', 'மாணவர் திட்ட வரைவு. இறுதி உரையை சபை அங்கீகரிக்க வேண்டும்.')}</T></Screen>
}

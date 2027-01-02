import { Hero, isLocal, Note, Row, Screen, T, useApp } from '@cleenfleet/ui'
import { Redirect, router } from 'expo-router'
import { ArrowRight, Clock, RotateCcw, ShieldCheck, TriangleAlert } from 'lucide-react-native'
import { View } from 'react-native'
import { useDriver } from '../lib/data'
import { B, Chip, Facts, Initials, LogoBar, spanShort } from '../lib/parts'

export default function Verified() {
  const { x, c } = useApp(), { w, reload } = useDriver(), { me, driver, truck, route, slot, council, check } = w!
  if (!check) return <Redirect href="/" />
  const passed = check?.status === 'passed', failed = check?.status === 'failed'
  const tone = passed ? 'green' : failed ? 'red' : 'amber'
  const Icon = passed ? ShieldCheck : failed ? TriangleAlert : Clock
  return (
    <Screen tab="home" head={<LogoBar chip={<Chip tone={tone} icon={Icon} text={passed ? x('Authorized', 'අවසර ඇත', 'அனுமதிக்கப்பட்டது') : failed ? x('Rejected', 'ප්‍රතික්ෂේපයි', 'நிராகரிக்கப்பட்டது') : x('Pending review', 'අනුමැතියට යොමු කළා', 'மதிப்பாய்வில்')} />} />}
      dock={failed ? <B icon={RotateCcw} title={x('Try verification again', 'ආයෙ තහවුරු කරන්න', 'மீண்டும் சரிபார்')} onPress={() => router.replace('/face')} /> : !passed ? <B icon={RotateCcw} title={x('Check approval status', 'අනුමැතිය බලන්න', 'ஒப்புதல் நிலையைப் பார்')} onPress={reload} /> : <B after={ArrowRight} title={x('Open driver dashboard', 'මුල් පිටුවට', 'முகப்பைத் திற')} onPress={() => router.dismissTo('/')} />}>
      <Hero tone={tone} icon={Icon}
        title={passed ? x('Driver account verified', 'ගිණුම තහවුරුයි', 'கணக்கு சரிபார்க்கப்பட்டது') : failed ? x('Verification rejected', 'තහවුරු කිරීම ප්‍රතික්ෂේපයි', 'சரிபார்ப்பு நிராகரிக்கப்பட்டது') : x('Check-in submitted', 'පැමිණීම යොමු කළා', 'வருகை அனுப்பப்பட்டது')}
        text={passed ? x(`${council.name} confirmed your employee account and today's route.`, `${council.name} ඔබේ ගිණුම සහ අද මාර්ගය තහවුරු කළා.`, `${council.name} உங்கள் கணக்கையும் இன்றைய பாதையையும் உறுதிசெய்தது.`)
          : failed ? x('Your supervisor rejected this check-in. Take a new face photo to continue.', 'අධීක්ෂක මෙය ප්‍රතික්ෂේප කළා. නව ඡායාරූපයක් ගෙන නැවත උත්සාහ කරන්න.', 'மேற்பார்வையாளர் இதனை நிராகரித்தார். புதிய படம் எடுத்து மீண்டும் முயல்க.')
            : x('Wait for your supervisor to approve today’s check-in before starting duty. This screen updates automatically.', 'වැඩ අරඹන්න අධීක්ෂකගේ අනුමැතිය ලැබෙන තුරු ඉන්න. අනුමැතිය ලැබුණු විට මෙය යාවත්කාලීන වේ.', 'பணியைத் தொடங்க மேற்பார்வையாளரின் ஒப்புதலுக்காக காத்திருங்கள். இது தானாகப் புதுப்பிக்கப்படும்.')} />
      {isLocal && !passed && !failed && <Note text={x('Demo: In the council dashboard, open Driver verification, select your driver and choose Approve driver.', 'Demo එකට Council dashboard එකේ Driver verification යටතේ ඔබේ නම තෝරා Approve driver ඔබන්න.', 'Demo: சபைத் தளத்தில் Driver verification இல் உங்கள் பெயரைத் தேர்ந்து Approve driver ஐ அழுத்துங்கள்.')} />}
      <Facts title={x('Council assignment', 'සභාවේ පැවරුම', 'சபை ஒதுக்கீடு')} lines={[
        [x('Depot', 'ඩිපෝව', 'டிப்போ'), council.depot ?? '–'],
        [x('Shift', 'වාරය', 'பணி நேரம்'), slot ? `${x('Today', 'අද', 'இன்று')} · ${spanShort(slot.start_time, slot.end_time)}` : x('Rest day', 'නිවාඩු', 'ஓய்வு')],
        [x('Face photo', 'ඡායාරූපය', 'முகப் படம்'), <Chip key="c" tone={tone} text={passed && !check.photo_path ? x('Approved without photo', 'ඡායාරූපයක් නැතිව අනුමතයි', 'படமின்றி அங்கீகரிக்கப்பட்டது') : passed ? x('Verified', 'තහවුරුයි', 'சரி') : failed ? x('Rejected', 'ප්‍රතික්ෂේපයි', 'நிராகரிக்கப்பட்டது') : check?.photo_path ? x('Pending supervisor review', 'අධීක්ෂක පරීක්ෂාවේ', 'மேற்பார்வையாளர் ஆய்வில்') : x('No photo · pending review', 'ඡායාරූපය නෑ · පරීක්ෂාවේ', 'படம் இல்லை · ஆய்வில்')} />],
      ]}>
        <Row style={{ paddingVertical: 8 }}><Initials name={me.full_name} size={46} /><View style={{ flex: 1 }}><T f="M7" s={16}>{me.full_name}</T><T s={12} color={c.muted}>{driver.code} · {truck?.code} · {route?.code}</T></View></Row>
      </Facts>
    </Screen>
  )
}

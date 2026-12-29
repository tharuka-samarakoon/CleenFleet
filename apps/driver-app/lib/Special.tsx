import { Hero, Row, Screen, signOut, T, useApp } from '@cleenfleet/ui'
import { router } from 'expo-router'
import { ArrowLeft, Lock, Navigation, Phone, RefreshCw, ShieldCheck } from 'lucide-react-native'
import { View } from 'react-native'
import { metres, useDriver } from './data'
import { B, Chip, Facts, Initials, LogoBar, useCall } from './parts'

export function NoWork() {
  const { x } = useApp(), { w, reload } = useDriver(), call = useCall(), chip = (ok: boolean) => <Chip tone={ok ? 'green' : 'red'} text={ok ? x('Verified', 'හරි', 'சரி') : x('Missing', 'නෑ', 'இல்லை')} />
  const gave = w!.handover?.status === 'approved' && w!.handover.from_driver === w!.me.id
  return (
    <Screen head={<LogoBar chip={<Chip tone="red" icon={Lock} text={x('No route', 'මාර්ගයක් නෑ', 'பாதை இல்லை')} />} />} dock={<><B icon={RefreshCw} title={x('Check again', 'ආයෙ බලන්න', 'மீண்டும் பார்')} onPress={reload} /><B kind="plain" icon={Phone} title={x('Call depot supervisor', 'අධීක්ෂකට කතා කරන්න', 'மேற்பார்வையாளரை அழை')} onPress={call} /><B kind="line" icon={ArrowLeft} title={x('Back to sign in', 'ඉවත් වෙන්න', 'உள்நுழைவுக்குத் திரும்பு')} onPress={signOut} /></>}>
      <Hero tone="red" icon={Lock} title={x('No active assignment', 'අද වැඩක් පවරලා නෑ', 'பணி ஒதுக்கப்படவில்லை')} text={gave ? x('Your route was handed to another driver. Thank you.', 'ඔබේ මාර්ගය වෙන රියදුරෙක්ට දුන්නා. ස්තුතියි.', 'உங்கள் பாதை வேறு ஓட்டுநருக்கு மாற்றப்பட்டது. நன்றி.') : x('This account has no route assigned. The app opens once the council assigns you a truck and route.', 'මේ ගිණුමට මාර්ගයක් නෑ. සභාව ට්‍රක් එකක් සහ මාර්ගයක් දුන්නම ඇප් එක විවෘත වෙනවා.', 'இந்தக் கணக்கிற்குப் பாதை இல்லை. சபை ஒதுக்கியதும் திறக்கும்.')} />
      <Facts title={x('Account check', 'ගිණුම බැලීම', 'கணக்குச் சரிபார்ப்பு')} lines={[[x('Employee ID', 'සේවක අංකය', 'பணியாளர் எண்'), chip(true)], [x("Today's route", 'අද මාර්ගය', 'இன்றைய பாதை'), chip(!!w!.route)], [x('Truck', 'ට්‍රක්', 'வண்டி'), chip(!!w!.truck)]]} />
    </Screen>
  )
}
/** The first page for a driver who takes over a running route. */
export function Replacement({ done }: { done: () => void }) {
  const { x, c } = useApp(), d = useDriver(), { me, driver, route, truck, handover } = d.w!, rest = d.stops.filter((s) => !s.status), km = rest.slice(1).reduce((n, s, i) => n + metres(rest[i], s), 0) / 1000
  return (
    <Screen tab="home" head={<LogoBar chip={<Chip icon={ShieldCheck} text={x('Verified', 'තහවුරුයි', 'சரி')} />} />} dock={<><B icon={Navigation} title={x('Resume assigned route', 'ගමන දිගටම', 'பாதையைத் தொடர்')} onPress={() => { done(); router.push('/map') }} /><B kind="plain" title={x('Back to dashboard', 'මුල් පිටුවට', 'முகப்புக்கு')} onPress={done} /></>}>
      <Hero tone="green" icon={ShieldCheck} title={x('Replacement driver verified', 'ආදේශක රියදුරු තහවුරුයි', 'மாற்று ஓட்டுநர் சரி')} text={x(`${me.full_name} can continue Route ${route!.code} on truck ${truck!.code}.`, `${me.full_name}ට ${truck!.code} එකෙන් ${route!.code} දිගටම යන්න පුළුවන්.`, `${me.full_name} ${truck!.code} இல் ${route!.code} ஐத் தொடரலாம்.`)} />
      <Facts lines={[[x('Truck', 'ට්‍රක්', 'வண்டி'), `${truck!.code} · ${truck!.plate}`], [x('Resume from', 'පටන් ගන්නේ', 'தொடங்கும் இடம்'), d.next ? `#${d.next.seq} · ${d.next.name}` : '–'], [x('Remaining', 'ඉතිරි', 'மீதம்'), `${rest.length} · ${km.toFixed(1)} km`], [x('Handover', 'භාරදීම', 'ஒப்படைப்பு'), handover!.code]]}>
        <Row style={{ paddingBottom: 8 }}><Initials name={me.full_name} size={46} /><View style={{ flex: 1 }}><T f="M7" s={16}>{me.full_name}</T><T s={12} color={c.muted}>{driver.code} · {driver.licence}</T></View><Chip text={x('Active', 'ක්‍රියාත්මක', 'செயலில்')} /></Row>
      </Facts>
    </Screen>
  )
}

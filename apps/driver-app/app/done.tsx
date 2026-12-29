import { clock } from '@cleenfleet/shared'
import { Hero, Link, Screen, useAct, useApp } from '@cleenfleet/ui'
import { Redirect, router, useLocalSearchParams } from 'expo-router'
import { Clock, Flag, List, Map, RefreshCw, RotateCcw, TriangleAlert } from 'lucide-react-native'
import { useDriver } from '../lib/data'
import { B, Bar, Chip, Facts, look } from '../lib/parts'

/** What was just saved, and the way on. */
export default function Done() {
  const { id } = useLocalSearchParams<{ id: string }>(), { x } = useApp(), d = useDriver(), [busy, act] = useAct(), s = d.stops.find((i) => i.id === id)
  if (!d.active || !s?.status) return s && d.active ? <Redirect href="/stops" /> : null
  const l = look[s.status], total = d.stops.length, stop = `#${s.seq} · ${s.name}`, word = x(...l.name), sub = `${d.w!.route!.code} · ${x(`Stop ${s.seq} of ${total}`, `නැවතුම ${s.seq}/${total}`, `நிறுத்தம் ${s.seq}/${total}`)}`
  const undo = <Link style={{ alignSelf: 'center', paddingVertical: 6 }} icon={RotateCcw} title={x('Undo', 'ආපහු ගන්න', 'செயல்தவிர்')} onPress={() => { d.mark(s.id, null); router.replace({ pathname: '/stop/[id]', params: { id: s.id } }) }} />
  if (s.queued && d.offline) return (
    <Screen tab="stops" head={<Bar to="/stops" title={x('Stop saved offline', 'ෆෝන් එකේ සුරැකුවා', 'ஃபோனில் சேமிக்கப்பட்டது')} sub={sub} chip={<Chip tone="amber" icon={Clock} text={x('Queued', 'පෝලිමේ', 'வரிசையில்')} />} />} dock={<><B icon={List} title={x('Back to offline stops', 'නැවතුම් ලැයිස්තුවට', 'நிறுத்தப் பட்டியலுக்கு')} onPress={() => router.dismissTo('/stops')} /><B kind="plain" icon={RefreshCw} busy={busy === 're'} title={x('Reconnect', 'ආයෙ සම්බන්ධ වෙන්න', 'மீண்டும் இணை')} onPress={() => act('re', async () => { await d.flush(); await d.reload() })} /></>}>
      <Hero tone="green" icon={l.hero} title={x(`${s.name} saved`, `${s.name} සුරැකුවා`, `${s.name} சேமிக்கப்பட்டது`)} text={x(`${word} · stored on this phone. It uploads automatically when the signal returns.`, `${word} · ෆෝන් එකේ තියෙනවා. සිග්නල් ආවම තනියම යනවා.`, `${word} · சிக்னல் வந்ததும் தானாக அனுப்பப்படும்.`)} />
      <Facts title={x('Sync queue', 'යවන්න තියෙන', 'அனுப்ப வேண்டியவை')} chip={<Chip tone="amber" text={x(`${d.waiting} waiting`, `${d.waiting}ක්`, `${d.waiting} காத்திருக்கிறது`)} />} lines={[[`${x('Stop', 'නැවතුම', 'நிறுத்தம்')} ${stop}`, word], [x('Saved at', 'සුරැකුවේ', 'சேமித்த நேரம்'), clock(s.at!)], [x('Next stop', 'ඊළඟ', 'அடுத்து'), d.next ? `#${d.next.seq} · ${d.next.name}` : '–']]} />
      {undo}
    </Screen>
  )
  const blocked = s.status === 'blocked', chip = <Chip tone={l.tone} text={word} />, next = d.next ? <B icon={Map} kind={blocked ? 'plain' : 'main'} title={s.status === 'collected' ? x('Back to route map', 'සිතියමට', 'வரைபடத்திற்கு') : x('Continue to route map', 'සිතියමට යන්න', 'வரைபடத்தைத் தொடர்')} onPress={() => router.dismissTo('/map')} /> : <B icon={Flag} kind={blocked ? 'plain' : 'main'} title={x('All stops done · Go to Home', 'ඔක්කොම ඉවරයි · මුල් පිටුවට', 'அனைத்தும் முடிந்தது · முகப்பு')} onPress={() => router.dismissTo('/')} />
  return (
    <Screen tab="stops" head={<Bar to="/stops" title={x('Stop updated', 'නැවතුම සලකුණු කළා', 'நிறுத்தம் புதுப்பிக்கப்பட்டது')} sub={sub} chip={<Chip icon={l.icon} tone={l.tone} text={word} />} />} dock={<>{blocked && <B kind="red" icon={TriangleAlert} title={x('Report blocked road', 'පාර අවහිරයි කියන්න', 'பாதை தடையை அறிவி')} onPress={() => router.push({ pathname: '/delay', params: { kind: 'roadblock' } })} />}{next}</>}>
      <Hero tone={l.tone} icon={blocked ? TriangleAlert : l.hero} title={blocked ? x('Access blocked', 'යන්න බෑ', 'வழி தடை') : `${x('Stop', 'නැවතුම', 'நிறுத்தம்')} #${s.seq} ${lower(word)}`} text={s.status === 'collected' ? x(`${s.name} is marked as collected.`, `${s.name} කසළ ගත්තා කියලා සලකුණු කළා.`, `${s.name} சேகரிக்கப்பட்டது.`) : blocked ? x(`${s.name} is marked as blocked. The council sees this on the live board.`, `${s.name} අවහිරයි. සභාවට දැන් පේනවා.`, `${s.name} தடை. சபை நேரலையில் பார்க்கும்.`) : x(`No bins were out at ${s.name}. Residents there see this in their app.`, `${s.name} එකේ බඳුන් තිබ්බේ නෑ. පදිංචිකරුවන්ට ඇප් එකේ පේනවා.`, `${s.name} இல் தொட்டி இல்லை. மக்கள் செயலியில் பார்ப்பார்கள்.`)} />
      <Facts title={x('Update summary', 'සාරාංශය', 'சுருக்கம்')} lines={[[x('Stop', 'නැවතුම', 'நிறுத்தம்'), stop], [x('Time', 'වේලාව', 'நேரம்'), clock(s.at!)], ...(s.status === 'collected' ? [] : [[x('Reason', 'හේතුව', 'காரணம்'), blocked ? x("Truck couldn't reach", 'ට්‍රක් එකට යන්න බෑ', 'செல்ல முடியவில்லை') : x('No bins out', 'බඳුන් නෑ', 'தொட்டி இல்லை')] as [string, string]]), [x('Status', 'තත්ත්වය', 'நிலை'), chip], [x('Progress', 'ප්‍රගතිය', 'முன்னேற்றம்'), x(`${total - d.left} / ${total} stops`, `${total - d.left} / ${total}`, `${total - d.left} / ${total}`)]]} />
      {undo}
    </Screen>
  )
}
const lower = (w: string) => w.toLowerCase()

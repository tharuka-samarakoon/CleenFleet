import { clock } from '@cleenfleet/shared'
import { Hero, Map, Note, Screen, toast, useAct, useApp } from '@cleenfleet/ui'
import { router } from 'expo-router'
import { Check, List, LocateFixed, LocateOff, Map as MapIcon, RefreshCw, Satellite, WifiOff } from 'lucide-react-native'
import { useEffect, useRef, useState } from 'react'
import { View } from 'react-native'
import { useDriver } from './data'
import { B, Bar, Chip, StopRows, Tap } from './parts'

const useFrom = () => { const d = useDriver(), i = d.next ? d.stops.findIndex((s) => s.id === d.next!.id) : d.stops.length; return d.stops.slice(Math.max(0, i - 1), i + 5) }
const Off = () => { const { x } = useApp(); return <Chip tone="red" icon={WifiOff} text={x('Offline', 'සම්බන්ධ නෑ', 'இணைப்பில்லை')} /> }

/** The phone has no position. Everything else keeps working. */
export function Lost() {
  const { x } = useApp(), d = useDriver(), g = d.gps, bad = g.state !== 'on', was = useRef(bad), [back, setBack] = useState(false)
  useEffect(() => { if (was.current && g.state === 'on') setBack(true); if (bad) was.current = true }, [bad, g.state])
  const sub = `${d.w!.route?.code ?? ''}${g.seenAt ? ` · ${x('last fix', 'අන්තිමට', 'கடைசி')} ${clock(new Date(g.seenAt))}` : ''}`
  if (back) return (
    <Screen tab="map" head={<Bar title={x('Location recovered', 'ස්ථානය ආවා', 'இருப்பிடம் மீண்டது')} sub={sub} chip={<Chip icon={LocateFixed} text={x('GPS strong', 'GPS හොඳයි', 'GPS வலுவானது')} />} />} dock={<><B icon={MapIcon} title={x('Resume route map', 'සිතියමට', 'வரைபடத்தைத் தொடர்')} onPress={() => router.dismissTo('/map')} /><B kind="plain" title={x('GPS still unavailable', 'තාම GPS නෑ', 'GPS இன்னும் இல்லை')} onPress={() => { setBack(false); g.retry() }} /></>}>
      <View style={{ height: 176, borderRadius: 16, overflow: 'hidden' }}><Map style={{ flex: 1 }} stops={d.stops} truck={g.at} /></View>
      <Hero tone="green" icon={LocateFixed} title={x("You're back online", 'ආයෙ හරි', 'மீண்டும் இணைந்தது')} text={x('Live tracking resumed. Residents see the truck again.', 'සජීවී පෙන්වීම ආයෙ පටන් ගත්තා.', 'நேரலை மீண்டும் தொடங்கியது.')} />
    </Screen>
  )
  return (
    <Screen tab="map" head={<Bar title={x('GPS signal lost', 'GPS නැතිවුණා', 'GPS சிக்னல் இல்லை')} sub={sub} chip={<Chip tone="red" icon={LocateOff} text={x('No GPS', 'GPS නෑ', 'GPS இல்லை')} />} />} dock={<><B icon={RefreshCw} title={x('Retry connection', 'ආයෙ බලන්න', 'மீண்டும் முயற்சி')} onPress={() => { g.retry(); toast(x('Looking for GPS…', 'GPS හොයනවා…', 'GPS தேடுகிறது…')) }} /><B kind="line" icon={List} title={x('Use saved stop list', 'සුරැකි ලැයිස්තුව', 'சேமித்த பட்டியல்')} onPress={() => router.push('/book')} /></>}>
      <Hero tone="red" icon={LocateOff} title={x("We can't find your location", 'ඔබේ ස්ථානය හොයාගන්න බෑ', 'இருப்பிடம் தெரியவில்லை')} text={g.state === 'denied' ? x('Location is turned off for this app. Turn it on in the phone settings.', 'මේ ඇප් එකට ස්ථානය අක්‍රියයි. ෆෝන් සෙටින්ග්ස් වලින් දෙන්න.', 'இருப்பிடம் முடக்கப்பட்டுள்ளது. அமைப்பில் இயக்கவும்.') : x('The phone lost its GPS signal. Your route and stops are saved on this device.', 'ෆෝන් එකේ GPS නෑ. මාර්ගය සහ නැවතුම් මෙතන සුරැකියි.', 'GPS இல்லை. பாதையும் நிறுத்தங்களும் இங்கே உள்ளன.')} />
      <Note tone="amber" icon={WifiOff} title={x('Offline mode is ready', 'Offline වැඩ කරන්න පුළුවන්', 'இணைப்பின்றி தயார்')} text={x('Keep collecting. Updates sync when the signal returns.', 'දිගටම වැඩ කරන්න. සිග්නල් ආවම යැවෙනවා.', 'தொடருங்கள். சிக்னல் வந்ததும் அனுப்பப்படும்.')} />
      <Tap icon={Satellite} title={x('Use truck GPS unit', 'ට්‍රක් GPS උපකරණය', 'வண்டி GPS கருவி')} sub={`${d.w!.truck?.code} · ${d.w!.truck?.plate}`} onPress={() => router.push('/unit')} />
    </Screen>
  )
}
export function Book() {
  const { x } = useApp(), d = useDriver(), list = useFrom(), [busy, act] = useAct()
  return (
    <Screen tab="map" head={<Bar title={x('Offline route book', 'සුරැකි මාර්ගය', 'சேமித்த பாதை')} sub={`${d.at ? `${x('Saved', 'සුරැකුවේ', 'சேமித்தது')} ${clock(new Date(d.at))} · ` : ''}${d.w!.route!.code}`} chip={d.offline ? <Off /> : <Chip tone="red" icon={LocateOff} text={x('No GPS', 'GPS නෑ', 'GPS இல்லை')} />} />} dock={<><B icon={List} title={x('Open offline stop list', 'නැවතුම් ලැයිස්තුව', 'நிறுத்தப் பட்டியல்')} onPress={() => router.dismissTo('/stops')} /><B kind="plain" icon={RefreshCw} busy={busy === 're'} title={x('Reconnect', 'ආයෙ සම්බන්ධ වෙන්න', 'மீண்டும் இணை')} onPress={() => act('re', async () => { d.gps.retry(); await d.flush(); await d.reload() })} /></>}>
      <Note tone="red" icon={d.offline ? WifiOff : LocateOff} title={d.offline ? x('No signal', 'සිග්නල් නෑ', 'சிக்னல் இல்லை') : x('GPS unreachable', 'GPS නෑ', 'GPS இல்லை')} text={x('Follow the saved stop order. Tap a stop when it is done.', 'සුරැකි පිළිවෙළට යන්න. ඉවර වුණාම ඔබන්න.', 'சேமித்த வரிசையில் செல்லவும். முடிந்ததும் தட்டவும்.')} />
      <StopRows list={list} now={d.next?.id} tag={x('Next · from offline route book', 'ඊළඟ · සුරැකි ලැයිස්තුවෙන්', 'அடுத்து · சேமித்ததிலிருந்து')} onPress={(s) => router.push({ pathname: '/stop/[id]', params: { id: s.id } })} />
    </Screen>
  )
}
/** Stops without signal: one tap for the usual answer. */
export function OfflineStops() {
  const { x } = useApp(), d = useDriver(), n = d.next
  const done = async () => { const id = n!.id; d.mark(id, 'collected'); router.push({ pathname: '/done', params: { id } }) }
  return (
    <Screen tab="stops" head={<Bar title={x('Offline stop list', 'සුරැකි නැවතුම්', 'சேமித்த நிறுத்தங்கள்')} sub={`${d.w!.route!.code} · ${x(`${d.left} stops left`, `${d.left} ඉතිරියි`, `${d.left} மீதம்`)}`} chip={<Off />} />} dock={n && <B icon={Check} title={x(`Mark ${n.name} collected`, `${n.name} ගත්තා`, `${n.name} சேகரிக்கப்பட்டது`)} onPress={done} />}>
      <StopRows list={d.stops} now={n?.id} tag={x('Next · from offline route book', 'ඊළඟ · සුරැකි ලැයිස්තුවෙන්', 'அடுத்து · சேமித்ததிலிருந்து')} onPress={(s) => router.push({ pathname: '/stop/[id]', params: { id: s.id } })} />
    </Screen>
  )
}

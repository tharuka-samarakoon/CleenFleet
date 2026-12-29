import type { Council, Point, Route, Stop } from '@cleenfleet/types'
import { must } from '@cleenfleet/shared'
import { Btn, Card, db, Field, Hero, Label, Loading, Map, Pick, Row, Rules, Sheet, T, toast, useAct, useApp } from '@cleenfleet/ui'
import * as Location from 'expo-location'
import { House, Landmark, LocateFixed, Map as MapIcon, MapPin, MapPinOff, Signpost } from 'lucide-react-native'
import { useEffect, useMemo, useState } from 'react'
import { View } from 'react-native'

export interface Area { stop: string; address: string; lat: number; lng: number }
type Lane = Pick2<Route, 'id' | 'council_id' | 'code' | 'area' | 'ward' | 'zone'>
type Pick2<T, K extends keyof T> = { [P in K]: T[P] }
const apart = (a: Point, b: Point) => Math.hypot(a.lat - b.lat, (a.lng - b.lng) * Math.cos((a.lat * Math.PI) / 180)) * 111320

/** District, council, ward, street and the gate on the map. Used while signing up and from the profile. */
export function AreaForm({ now, set }: { now?: { stop: string; address: string } & Point; set: (a: Area | null) => void }) {
  const { x, c } = useApp(), [all, setAll] = useState<{ councils: Council[]; routes: Lane[]; stops: Stop[] } | null>(null), [err, setErr] = useState(false), [busy, act] = useAct()
  const [district, setDistrict] = useState<string | null>(null), [council, setCouncil] = useState<string | null>(null), [route, setRoute] = useState<string | null>(null), [stop, setStop] = useState<string | null>(now?.stop ?? null), [address, setAddress] = useState(now?.address ?? ''), [pin, setPin] = useState<Point | null>(now ? { lat: now.lat, lng: now.lng } : null), [ask, setAsk] = useState(false), [moving, setMoving] = useState(!now)
  const load = async () => {
    setErr(false)
    try {
      const [councils, routes, stops] = await Promise.all([must<Council[]>(db.from('councils').select('*').order('name')), must<Lane[]>(db.from('routes').select('id,council_id,code,area,ward,zone').order('code')), must<Stop[]>(db.from('route_stops').select('id,route_id,seq,name,lat,lng').order('seq'))])
      setAll({ councils, routes, stops })
      const r = routes.find((y) => y.id === stops.find((s) => s.id === now?.stop)?.route_id), served = councils.filter((y) => routes.some((q) => q.council_id === y.id)), k = councils.find((y) => y.id === r?.council_id) ?? (served.length === 1 ? served[0] : undefined)
      if (k) { setCouncil(k.id); setDistrict(k.district) }
      if (r) setRoute(r.id)
    } catch { setErr(true) }
  }
  useEffect(() => { load() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { set(stop && pin && address.trim() ? { stop, address: address.trim(), ...pin } : null) }, [stop, address, pin?.lat, pin?.lng]) // eslint-disable-line react-hooks/exhaustive-deps
  const streets = useMemo(() => (all?.stops ?? []).filter((s) => s.route_id === route), [all, route])
  if (err) return <View style={{ gap: 12 }}><Hero icon={MapPinOff} title={x('Could not load the streets', 'පාරවල් ගන්න බැරි වුණා', 'தெருக்களை ஏற்ற முடியவில்லை')} size={20} /><Btn title={x('Try Again', 'ආයෙ උත්සාහ කරන්න', 'மீண்டும் முயற்சி')} onPress={load} /></View>
  if (!all) return <Loading />

  const choose = (s: Stop) => { setStop(s.id); setPin({ lat: s.lat, lng: s.lng }); setAddress((a) => (!a || all.stops.some((o) => a === o.name) ? s.name : a)) }
  const locate = () => act('gps', async () => {
    setAsk(false)
    if (!(await Location.requestForegroundPermissionsAsync()).granted) return toast(x('Location is off', 'ස්ථානය වහලා', 'இருப்பிடம் முடக்கம்'), undefined, x('Choose your street from the list.', 'ලැයිස්තුවෙන් පාර තෝරන්න.', 'பட்டியலில் தெருவைத் தேர்ந்தெடுக்கவும்.'), true)
    const p = (await Location.getCurrentPositionAsync({})).coords, me = { lat: p.latitude, lng: p.longitude }, best = [...all.stops].sort((a, b) => apart(a, me) - apart(b, me))[0]
    if (!best || apart(best, me) > 3000) return toast(x('No collection route near you yet', 'ඔබ ළඟ තාම මාර්ගයක් නෑ', 'அருகில் சேகரிப்புப் பாதை இல்லை'), undefined, undefined, true)
    const r = all.routes.find((y) => y.id === best.route_id)!, k = all.councils.find((y) => y.id === r.council_id)
    setDistrict(k?.district ?? null); setCouncil(r.council_id); setRoute(r.id); choose(best); setPin(me); setMoving(true)
  })
  const districts = [...new Set(all.councils.map((k) => k.district))]
  return <>
    <Card style={{ gap: 10 }}>
      <Row gap={6}><MapPin size={16} color={c.accent} /><Label color={c.ink}>{x('Location details', 'ප්‍රදේශය', 'இட விவரங்கள்')}</Label></Row>
      <Pick label={x('District', 'දිස්ත්‍රික්කය', 'மாவட்டம்')} icon={MapIcon} items={districts.map((id) => ({ id, label: id }))} value={district} set={(d) => { setDistrict(d); setCouncil(null); setRoute(null); setStop(null) }} />
      <Pick label={x('Council', 'සභාව', 'சபை')} icon={Landmark} items={all.councils.filter((k) => !district || k.district === district).map((k) => ({ id: k.id, label: k.name }))} value={council} set={(k) => { setCouncil(k); setRoute(null); setStop(null) }} />
      <Pick label={x('Ward / Zone', 'වාට්ටුව / කලාපය', 'வட்டாரம்')} icon={MapPin} items={all.routes.filter((r) => r.council_id === council).map((r) => ({ id: r.id, label: `${r.ward || r.code} (${r.zone || r.area})`, sub: r.area }))} value={route} set={(r) => { setRoute(r); setStop(null) }} />
      <Pick label={x('Street', 'පාර', 'தெரு')} icon={Signpost} find={x('Search your street', 'පාර හොයන්න', 'தெருவைத் தேடு')} items={streets.map((s) => ({ id: s.id, label: s.name }))} value={stop} set={(id) => choose(streets.find((s) => s.id === id)!)} />
      <Field icon={House} placeholder={x('House number and street', 'ගෙදර අංකය සහ පාර', 'வீட்டு எண், தெரு')} accessibilityLabel={x('Street Address', 'ලිපිනය', 'முகவரி')} value={address} onChangeText={setAddress} maxLength={120} box={{ backgroundColor: c.bg }} />
      <Btn kind="text" h={40} s={14} icon={LocateFixed} busy={busy === 'gps'} title={x('Use my current location', 'මම ඉන්න තැන ගන්න', 'என் இருப்பிடத்தைப் பயன்படுத்து')} onPress={() => setAsk(true)} />
    </Card>
    {pin && stop && <Card style={{ gap: 10 }}>
      <Row gap={6}><MapPin size={16} color={c.accent} /><Label color={c.ink}>{x('Confirm home gate location', 'ගේට්ටුව තියෙන තැන', 'வீட்டு வாசல் இடம்')}</Label></Row>
      <Map key={moving ? 'move' : 'see'} style={{ height: moving ? 230 : 160, borderRadius: 12, overflow: 'hidden' }} home={pin} homeLabel={address.trim() || undefined} onPick={moving ? setPin : undefined} />
      {moving ? <T s={13} center color={c.muted}>{x('Tap the map where your gate is.', 'ගේට්ටුව තියෙන තැන සිතියමේ ඔබන්න.', 'வாசல் உள்ள இடத்தை வரைபடத்தில் தட்டவும்.')}</T> : <Btn kind="soft" h={44} s={14} icon={MapPin} title={x('Adjust Pin on Map', 'සිතියමේ තැන හදන්න', 'இடத்தை மாற்று')} onPress={() => setMoving(true)} />}
    </Card>}
    <Sheet open={ask} close={() => setAsk(false)}>
      <Hero ring tone="amber" icon={MapPinOff} title={x('Turn on location to find your street', 'පාර හොයාගන්න ස්ථානය දෙන්න', 'தெருவைக் கண்டறிய இருப்பிடத்தை இயக்கவும்')} text={x('CleenFleet reads your location once, when you press this button. It is never shared with other residents.', 'මේ බොත්තම එබුවම එක පාරක් විතරයි ස්ථානය ගන්නේ. වෙන කාටවත් පෙන්නන්නේ නෑ.', 'இந்தப் பொத்தானை அழுத்தும்போது ஒருமுறை மட்டுமே எடுக்கப்படும். பிறருடன் பகிரப்படாது.')} size={22} />
      <Rules items={[[x('See how far the truck is from home', 'ට්‍රක් එක කොච්චර දුරද බලන්න', 'வண்டி எவ்வளவு தூரம் எனப் பார்க்க'), true], [x('Get an alert when it is close', 'ළං වුණාම දැනුම්දීමක් ගන්න', 'நெருங்கும்போது அறிவிப்பு'), true]]} />
      <Btn icon={MapPin} title={x('Allow Location Access', 'ස්ථානය දෙන්න', 'இருப்பிடத்தை அனுமதி')} onPress={locate} /><Btn kind="text" title={x('Choose my street instead', 'මම පාර තෝරන්නම්', 'நானே தெருவைத் தேர்வு செய்கிறேன்')} onPress={() => setAsk(false)} />
    </Sheet>
  </>
}

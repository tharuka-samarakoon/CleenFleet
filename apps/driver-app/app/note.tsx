import { clock } from '@cleenfleet/shared'
import { Card, Dot, Field, getPhoto, Hero, Link, Row, Screen, T, useAct, useApp } from '@cleenfleet/ui'
import { Redirect, useLocalSearchParams } from 'expo-router'
import { ArrowLeft, Camera, Check, Images, Pencil } from 'lucide-react-native'
import { useState } from 'react'
import { Image, Pressable, View } from 'react-native'
import { useDriver } from '../lib/data'
import { B, Bar, Chip, goBack } from '../lib/parts'

export default function NotePage() {
  const { id } = useLocalSearchParams<{ id: string }>(), { x, c } = useApp(), d = useDriver(), s = d.stops.find((i) => i.id === id), old = d.drafts.find((n) => n.stop === id), [uri, setUri] = useState(old?.uri ?? null), [text, setText] = useState(old?.text ?? s?.note ?? ''), [at] = useState(() => clock(new Date())), [saved, setSaved] = useState(false), [busy, act] = useAct()
  if (!d.active || !s) return <Redirect href="/stops" />
  const take = (from: 'camera' | 'gallery') => act(from, async () => { const p = await getPhoto(from); if (p) setUri(p) }), sub = `${x('Stop', 'නැවතුම', 'நிறுத்தம்')} #${s.seq} · ${s.name}`
  if (saved) return (
    <Screen tab="stops" head={<Bar title={x('Saved', 'සුරැකුවා', 'சேமிக்கப்பட்டது')} sub={sub} chip={<Chip icon={Check} text={x('Saved', 'සුරැකුවා', 'சேமிக்கப்பட்டது')} />} />} dock={<B icon={ArrowLeft} title={x('Return to stop status', 'නැවතුමට ආපහු', 'நிறுத்தத்திற்குத் திரும்பு')} onPress={() => goBack('/stops')} />}>
      <Hero tone="green" icon={Check} title={uri && text ? x('Photo and note saved', 'ඡායාරූපය සහ සටහන සුරැකුවා', 'படமும் குறிப்பும் சேமிக்கப்பட்டன') : uri ? x('Photo saved', 'ඡායාරූපය සුරැකුවා', 'படம் சேமிக்கப்பட்டது') : x('Note saved', 'සටහන සුරැකුවා', 'குறிப்பு சேமிக்கப்பட்டது')} text={s.status ? x('The council can see them on the stop record. Residents only see the stop status.', 'සභාවට පේනවා. පදිංචිකරුවන්ට පේන්නේ තත්ත්වය විතරයි.', 'சபை பார்க்கலாம். மக்களுக்கு நிலை மட்டும் தெரியும்.') : x('It goes to the council when you mark this stop.', 'නැවතුම සලකුණු කළාම සභාවට යනවා.', 'நிறுத்தத்தைக் குறித்ததும் சபைக்குச் செல்லும்.')} />
      <Card pad={13}><Row>{uri && <Image source={{ uri }} style={{ width: 72, height: 72, borderRadius: 10 }} />}<View style={{ flex: 1 }}><T f="I7">{[uri && x('1 photo', 'ඡායාරූප 1', '1 படம்'), text && x('1 note', 'සටහන් 1', '1 குறிப்பு')].filter(Boolean).join(' · ')}</T>{text !== '' && <T s={13} color={c.muted}>“{text}”</T>}</View></Row></Card>
    </Screen>
  )
  return (
    <Screen tab="stops" head={<Bar to="/stops" title={uri ? x('Photo attached', 'ඡායාරූපය දැම්මා', 'படம் இணைக்கப்பட்டது') : x('Add photo or note', 'ඡායාරූපයක් හෝ සටහනක්', 'படம் அல்லது குறிப்பு')} sub={sub} chip={uri ? <Chip icon={Camera} text={x('1 photo', 'ඡායාරූප 1', '1 படம்')} /> : <Chip tone="grey" text={x('Optional', 'කැමති නම්', 'விருப்பம்')} />} />} dock={<B icon={Check} title={uri ? x('Save photo and note', 'සුරකින්න', 'சேமி') : x('Save note', 'සටහන සුරකින්න', 'குறிப்பைச் சேமி')} disabled={!uri && !text.trim()} onPress={() => { d.note(s.id, text, uri); setSaved(true) }} />}>
      {uri ? <><Image source={{ uri }} style={{ width: '100%', height: 220, borderRadius: 16 }} accessibilityLabel={x('Photo', 'ඡායාරූපය', 'படம்')} /><Card pad={12}><Row><Dot icon={Camera} size={36} /><View style={{ flex: 1 }}><T f="I7">{x('Stop photo', 'නැවතුමේ ඡායාරූපය', 'நிறுத்தப் படம்')}</T><T s={12} color={c.muted}>{at}</T></View><Link s={13} color={c.red} title={x('Remove', 'අයින් කරන්න', 'நீக்கு')} onPress={() => setUri(null)} /></Row></Card></>
        : <><Pressable accessibilityRole="button" disabled={!!busy} onPress={() => take('camera')} style={{ height: 150, borderRadius: 16, borderWidth: 2, borderStyle: 'dashed', borderColor: c.dash, backgroundColor: c.quiet, alignItems: 'center', justifyContent: 'center', gap: 8 }}><Dot icon={Camera} size={40} /><T f="I7">{x('Take a photo', 'ඡායාරූපයක් ගන්න', 'படம் எடு')}</T></Pressable><Link icon={Images} style={{ alignSelf: 'center' }} title={x('Choose from gallery', 'ගැලරියෙන් ගන්න', 'கேலரியிலிருந்து தேர்வு')} onPress={() => take('gallery')} /></>}
      <Field label={x('Note for the council', 'සභාවට සටහනක්', 'சபைக்கு குறிப்பு')} icon={Pencil} multiline maxLength={200} value={text} onChangeText={setText} placeholder={x('e.g. Bins placed late, gate locked…', 'උදා: බඳුන් පරක්කු වෙලා තිබ්බා…', 'உ.ம். கதவு பூட்டியிருந்தது…')} box={{ minHeight: 96 }} />
    </Screen>
  )
}

import { clock, dayMonth } from '@cleenfleet/shared'
import { Card, db, getPhoto, Label, Link, Map, Note, Screen, sendPhoto, T, toast, useAct, useApp, usePhoto } from '@cleenfleet/ui'
import { Redirect, useLocalSearchParams } from 'expo-router'
import { Camera, Check, Navigation } from 'lucide-react-native'
import { useEffect, useState } from 'react'
import { Image, View } from 'react-native'
import { useDriver } from '../../lib/data'
import { B, Bar, Chip, Facts, goBack, navigateTo } from '../../lib/parts'

/** A pickup the council sent this crew to because of a resident's report. */
export default function Extra() {
  const { id } = useLocalSearchParams<{ id: string }>(), { x, c, t, lang } = useApp(), d = useDriver(), e = d.w!.extra.find((i) => i.id === id), [uri, setUri] = useState<string | null>(null), [busy, act] = useAct(), seen = usePhoto(e?.photo_path)
  const start = e?.slot_start ? Date.parse(e.slot_start) : 0
  const [now, setNow] = useState(Date.now)
  // Wake up when the pickup opens, including after a council reschedule.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const tick = () => {
      const time = Date.now()
      setNow(time)
      if (start > time) timer = setTimeout(tick, Math.min(start - time, 60000))
    }
    tick()
    return () => clearTimeout(timer)
  }, [start])
  const early = now < start
  if (!e) return <Redirect href="/stops" />
  const at = e.lat != null && e.lng != null ? { lat: e.lat, lng: e.lng } : null
  const shoot = () => act('photo', async () => { const p = await getPhoto('camera'); if (p) setUri(p) })
  const save = () => !early && act('save', async () => { const { error } = await db.rpc('handle_complaint', { p_id: e.id, p_action: 'resolve', p_photo: uri ? await sendPhoto(d.userId, uri) : null }); if (error) throw error; toast(x('Follow-up done', 'ඉවරයි', 'முடிந்தது')); await d.reload(); goBack('/stops') })
  return (
    <Screen tab="stops" head={<Bar to="/stops" title={x('Follow-up pickup', 'අමතර එකතු කිරීම', 'கூடுதல் சேகரிப்பு')} sub={`${e.code} · ${e.other || t(e.type)}`} chip={<Chip tone="amber" text={x('Assigned', 'පවරලා', 'ஒதுக்கப்பட்டது')} />} />} dock={<B icon={Check} title={x('Pickup done', 'කසළ ගත්තා', 'சேகரித்தாயிற்று')} disabled={early || (e.need_proof && !uri)} busy={busy === 'save'} onPress={save} />}>
      {at && <View style={{ height: 150, borderRadius: 16, overflow: 'hidden' }}><Map style={{ flex: 1 }} home={at} homeLabel={e.address} /></View>}
      <Facts lines={[[x('Address', 'ලිපිනය', 'முகவரி'), e.address], ...(e.slot_start && e.slot_end ? [[x('Date', 'දිනය', 'தேதி'), dayMonth(lang, e.slot_start, true)] as [string, string], [x('Time', 'වේලාව', 'நேரம்'), `${clock(e.slot_start)} – ${clock(e.slot_end)}`] as [string, string]] : []), [x('Waste', 'කසළ', 'கழிவு'), e.waste ? t(e.waste) : '–']]} />
      {early && <Note tone="amber" text={x('You can finish this pickup once its time slot starts.', 'නියමිත වේලාව ආරම්භ වුණාම මේ එකතු කිරීම අවසන් කරන්න පුළුවන්.', 'ஒதுக்கப்பட்ட நேரம் தொடங்கியதும் இந்தச் சேகரிப்பை முடிக்கலாம்.')} />}
      {e.crew_note && <Note title={x('From the council', 'සභාවෙන්', 'சபையிடமிருந்து')} text={e.crew_note} />}
      {seen && <Image source={{ uri: seen }} style={{ width: '100%', height: 150, borderRadius: 14 }} accessibilityLabel={x("Resident's photo", 'පැමිණිල්ලේ ඡායාරූපය', 'மக்களின் படம்')} />}
      {at && <B kind="plain" h={48} icon={Navigation} title={x('Directions', 'පාර පෙන්වන්න', 'வழிகாட்டு')} onPress={() => navigateTo(at)} />}
      {!early && <Card style={{ gap: 10 }}><Label color={c.accent}>{x('Proof photo', 'සාක්ෂි ඡායාරූපය', 'ஆதாரப் படம்')}</Label>{uri ? <><Image source={{ uri }} style={{ width: '100%', height: 150, borderRadius: 12 }} /><Link title={x('Retake', 'ආයෙ ගන්න', 'மீண்டும் எடு')} onPress={shoot} /></> : <><T s={13} color={c.muted}>{e.need_proof ? x('The council asked for a photo after the pickup.', 'ගත්තට පස්සේ ඡායාරූපයක් ඕනෑ.', 'சேகரித்த பின் படம் தேவை.') : x('Optional', 'කැමති නම්', 'விருப்பம்')}</T><B kind="line" h={46} icon={Camera} busy={busy === 'photo'} title={x('Take a photo', 'ඡායාරූපයක් ගන්න', 'படம் எடு')} onPress={shoot} /></>}</Card>}
    </Screen>
  )
}

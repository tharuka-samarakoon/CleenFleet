import { must } from '@cleenfleet/shared'
import { Avatar, Btn, db, Field, getPhoto, Head, Screen, sendPhoto, T, toast, useAct, useApp } from '@cleenfleet/ui'
import { router } from 'expo-router'
import { Camera } from 'lucide-react-native'
import { useEffect, useState } from 'react'
import { Pressable, View } from 'react-native'
import { goBack } from '../lib/auth'
import { useResident } from '../lib/data'
import { areaText } from '../lib/parts'
export default function Edit() {
  const { x, c } = useApp(), { me, home, userId } = useResident(), h = home.data!, p = me.data!, [f, set] = useState({ name: p.full_name, phone: p.phone ?? '', address: h.home.address }), [email, setEmail] = useState(''), [busy, act] = useAct()
  useEffect(() => { db.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? '')) }, [])
  const phoneOk = !f.phone || /^\+?[\d ]{9,16}$/.test(f.phone)
  const photo = () => act('pic', async () => { const uri = await getPhoto('gallery', 480); if (!uri) return; await must(db.from('profiles').update({ avatar_path: await sendPhoto(userId, uri) }).eq('id', userId)); await me.reload() })
  const save = () => act('save', async () => { await must(db.from('profiles').update({ full_name: f.name.trim(), phone: f.phone.trim() || null }).eq('id', userId)); if (f.address.trim() !== h.home.address) await must(db.rpc('set_home', { p_stop: h.stop.id, p_address: f.address.trim(), p_lat: h.home.lat, p_lng: h.home.lng })); await Promise.all([me.reload(), home.reload()]); toast(x('Profile saved', 'සුරැකුවා', 'சேமிக்கப்பட்டது')); goBack('/profile') })
  return (
    <Screen tab="profile" gap={14} head={<Head center chevron title={x('Edit Profile', 'පැතිකඩ වෙනස් කරන්න', 'சுயவிவரத்தைத் திருத்து')} back={() => goBack('/profile')} />}>
      <View style={{ alignItems: 'center', gap: 8 }}><Pressable accessibilityRole="button" accessibilityLabel={x('Change photo', 'ඡායාරූපය වෙනස් කරන්න', 'படத்தை மாற்று')} disabled={busy === 'pic'} onPress={photo}><Avatar name={p.full_name} path={p.avatar_path} size={96} ring /><View style={{ position: 'absolute', right: -2, bottom: 2, width: 34, height: 34, borderRadius: 17, borderWidth: 2, borderColor: c.card, backgroundColor: c.brand, alignItems: 'center', justifyContent: 'center' }}><Camera size={16} color={c.onBrand} /></View></Pressable><T s={13} color={c.muted}>{areaText(h)} • CF-RES-{h.member_no}</T></View>
      <Field label={x('Full Name', 'සම්පූර්ණ නම', 'முழுப் பெயர்')} value={f.name} onChangeText={(name) => set({ ...f, name })} maxLength={80} />
      <Field label={x('Registered Address', 'ලිපිනය', 'பதிவு முகவரி')} value={f.address} onChangeText={(address) => set({ ...f, address })} maxLength={120} hint={x('Moved to another street? Use My Registered Area.', 'වෙන පාරකට ගියාද? මගේ ප්‍රදේශය වලින් වෙනස් කරන්න.', 'வேறு தெருவுக்கு மாறினால் "என் பகுதி" ஐப் பயன்படுத்தவும்.')} />
      <Field label={x('Email Address', 'ඊමේල් ලිපිනය', 'மின்னஞ்சல்')} value={email} editable={false} hint={x('This is how you log in, so it cannot be changed here.', 'ඇතුල් වෙන්නේ මේකෙන් නිසා මෙතනින් වෙනස් කරන්න බෑ.', 'உள்நுழைய இது தேவை; இங்கே மாற்ற முடியாது.')} style={{ color: c.muted }} />
      <Field label={x('Phone Number', 'දුරකථන අංකය', 'தொலைபேசி')} value={f.phone} onChangeText={(phone) => set({ ...f, phone })} keyboardType="phone-pad" autoComplete="tel" error={phoneOk ? undefined : x('Check the number', 'අංකය හරිද බලන්න', 'எண்ணைச் சரிபார்க்கவும்')} />
      <Btn title={x('Save Changes', 'සුරකින්න', 'மாற்றங்களைச் சேமி')} busy={busy === 'save'} disabled={!f.name.trim() || !f.address.trim() || !phoneOk} onPress={save} />
    </Screen>
  )
}

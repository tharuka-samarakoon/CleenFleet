import { art, Card, Head, Row, Screen, T, useApp } from '@cleenfleet/ui'
import { router } from 'expo-router'
import { Image, Pressable, View } from 'react-native'
import { goBack } from '../../lib/auth'
import { binName, sorting, WASTES } from '../../lib/looks'
export default function Guide() {
  const { x, c, lang } = useApp(), li = lang === 'en' ? 0 : lang === 'si' ? 1 : 2, open = (w: string) => router.push({ pathname: '/guide/[waste]', params: { waste: w } })
  const short = { wet: x('Organic / Wet', 'දිරන', 'ஈர'), recycle: x('Recyclables', 'ප්‍රතිචක්‍රීකරණ', 'மறுசுழற்சி'), general: x('General Waste', 'සාමාන්‍ය', 'பொது') }, long = { ...short, wet: x('Organics', 'දිරන කසළ', 'ஈரக் கழிவு') }, bar = { wet: '#14532d', recycle: '#2563eb', general: '#0f172a' }
  return (
    <Screen tab="schedule" head={<Head chevron title={x('Waste Segregation Guide', 'කසළ වෙන් කරන හැටි', 'கழிவு பிரிப்பு வழிகாட்டி')} back={() => goBack('/')} />}>
      <T color={c.muted}>{x('Clear rules for sorting and preparing recyclables for Sri Lankan municipal standards.', 'ලංකාවේ සභා ප්‍රමිතියට කසළ වෙන් කරන හැටි.', 'இலங்கை மாநகர தரத்திற்கான எளிய விதிகள்.')}</T>
      <Row gap={8}>{WASTES.map((w) => <Pressable key={w} accessibilityRole="button" accessibilityLabel={short[w]} onPress={() => open(w)} style={{ flex: w === 'recycle' ? 1.5 : 1, height: 126, borderRadius: 14, overflow: 'hidden', backgroundColor: c.card }}><Image source={art[w]} style={{ width: '100%', flex: 1 }} resizeMode="cover" /><View style={{ height: 30, alignItems: 'center', justifyContent: 'center', backgroundColor: bar[w] }}><T f="I7" s={12} numberOfLines={1} color="#fff">{short[w]}</T></View></Pressable>)}</Row>
      {WASTES.map((w) => <Card key={w} onPress={() => open(w)} label={long[w]}><View style={{ flexDirection: 'row', gap: 12 }}><Image source={art[w]} style={{ width: 56, height: 56, borderRadius: 12 }} /><View style={{ flex: 1, gap: 4 }}><Row style={{ justifyContent: 'space-between' }}><T f="M8" s={16}>{long[w]}</T><T f="I7" s={12} color={{ wet: c.accent, recycle: c.blue, general: c.grey }[w]}>{binName(x, w)}</T></Row><T s={13} color={c.muted}>{sorting[w].about[li]}</T></View></View></Card>)}
    </Screen>
  )
}

import type { Waste } from '@cleenfleet/types'
import { art, Row, Screen, T, useApp } from '@cleenfleet/ui'
import { useLocalSearchParams } from 'expo-router'
import { Check, ChevronLeft, X } from 'lucide-react-native'
import { Image, Pressable, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { goBack } from '../../lib/auth'
import { useResident } from '../../lib/data'
import { longDay, timeText } from '../../lib/dates'
import { sorting, wasteName } from '../../lib/looks'
export default function OneWaste() {
  const { waste = 'wet' } = useLocalSearchParams<{ waste: Waste }>(), { x, c, lang } = useApp(), { slots } = useResident(), safe = useSafeAreaInsets(), li = lang === 'en' ? 0 : lang === 'si' ? 1 : 2, s = sorting[waste], mine = slots.filter((y) => y.waste === waste)
  const list = (items: [string, string, string][], good: boolean) => items.map((y) => <Row key={y[0]} gap={9}><View style={{ width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: good ? c.greenBg : '#dc2626' }}>{good ? <Check size={12} strokeWidth={3} color={c.green} /> : <X size={12} strokeWidth={3} color="#fff" />}</View><T f="I5">{y[li]}</T></Row>)
  return (
    <Screen tab="schedule" under bg={c.card} pad={0} gap={0}>
      <View style={{ marginTop: -16 }}><Image source={waste === 'recycle' ? art.recycleTop : art[waste]} style={{ width: '100%', height: 208 + safe.top }} resizeMode="cover" /><Pressable accessibilityRole="button" accessibilityLabel={x('Back', 'ආපහු', 'பின்')} onPress={() => goBack('/')} style={{ position: 'absolute', top: safe.top + 20, left: 16, width: 40, height: 40, borderRadius: 20, backgroundColor: c.card, alignItems: 'center', justifyContent: 'center' }}><ChevronLeft size={20} color={c.ink} /></Pressable></View>
      <View style={{ padding: 20, gap: 9 }}><T f="M8" s={24}>{wasteName(x, waste)}</T><T f="I6" s={15}>{s.kinds?.[li] ?? s.about[li]}</T><T f="M8" s={16} style={{ marginTop: 6 }}>{x('Accepted Items', 'දාන්න පුළුවන්', 'ஏற்கப்படுபவை')}</T>{list(s.yes, true)}<T f="M8" s={16} style={{ marginTop: 8 }}>{x('Not Accepted', 'දාන්න බෑ', 'ஏற்கப்படாதவை')}</T>{list(s.no, false)}
        <View style={{ marginTop: 8, borderRadius: 14, borderWidth: 1, borderColor: c.line, backgroundColor: c.bg, padding: 13, gap: 3 }}><T f="M8" s={16}>{x('Schedule', 'දවස්', 'அட்டவணை')}</T><T color={c.muted}>{mine.length ? `${x('Collection every', 'හැම', 'ஒவ்வொரு')} ${mine.map((y) => longDay(lang, y.dow)).join(', ')} • ${timeText(mine[0].start_time)}` : x('Not collected on your route', 'ඔබේ මාර්ගයේ ගන්නේ නෑ', 'உங்கள் பாதையில் இல்லை')}</T></View></View>
    </Screen>
  )
}

import { clock } from '@cleenfleet/shared'
import { Btn, Map, Rules, T, Tag, toast, useApp } from '@cleenfleet/ui'
import { router } from 'expo-router'
import { Bell, ChevronLeft, Clock, Leaf, Navigation, Truck } from 'lucide-react-native'
import { Pressable, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { goBack } from '../lib/auth'
import { useResident } from '../lib/data'
import { waste, wasteName } from '../lib/looks'
import { far, minsTo } from '../lib/parts'
import { alertNow, askToNotify } from '../lib/reminders'

export default function Near() {
  const { x, c } = useApp(), { home, line, prefs } = useResident(), h = home.data!, tk = h.truck, safe = useSafeAreaInsets(), w = tk?.waste ?? h.today?.waste, here = h.state === 'near' && !h.stale
  const later = async () => { if (await askToNotify()) { alertNow(x('Put your bins at the gate now', 'දැන් බඳුන් ගේට්ටුව ළඟට තියන්න', 'தொட்டிகளை இப்போதே வாசலில் வைக்கவும்'), '', 120); toast(x('We will remind you in 2 minutes', 'විනාඩි 2කින් මතක් කරන්නම්', '2 நிமிடத்தில் நினைவூட்டுவோம்')) } else toast(x('Notifications are off on this phone', 'දැනුම්දීම් වහලා', 'அறிவிப்புகள் முடக்கம்'), undefined, undefined, true) }
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={{ flex: 1 }} pointerEvents="none"><Map style={{ flex: 1 }} stops={line} truck={tk?.lat ? { lat: tk.lat, lng: tk.lng! } : null} home={h.home} /></View><View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#0f172a73', zIndex: 900 }]} />
      <Pressable accessibilityRole="button" accessibilityLabel={x('Back', 'ආපහු', 'பின்')} onPress={() => goBack('/')} style={{ position: 'absolute', zIndex: 901, top: safe.top + 12, left: 16, width: 44, height: 44, borderRadius: 22, backgroundColor: c.card, alignItems: 'center', justifyContent: 'center' }}><ChevronLeft size={21} color={c.ink} /></Pressable>
      <View style={{ zIndex: 901, marginTop: -26, backgroundColor: c.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingTop: 12, paddingBottom: Math.max(safe.bottom, 20), gap: 14, alignItems: 'stretch' }}>
        <View style={{ width: 40, height: 5, borderRadius: 3, backgroundColor: c.dash, alignSelf: 'center' }} />
        <View style={{ alignSelf: 'center', width: 88, height: 88, borderRadius: 44, backgroundColor: c.soft, alignItems: 'center', justifyContent: 'center' }}><View style={{ width: 62, height: 62, borderRadius: 31, backgroundColor: c.brand, alignItems: 'center', justifyContent: 'center' }}><Truck size={28} color={c.onBrand} /></View></View>
        <T f="M8" s={24} center>{here && h.metres != null ? x(`Your truck is ${far(h.metres, prefs.miles)} away`, `ට්‍රක් එක ${far(h.metres, prefs.miles)} දුරින්`, `வண்டி ${far(h.metres, prefs.miles)} தொலைவில்`) : here ? x('Your truck is close', 'ට්‍රක් එක ළඟයි', 'வண்டி அருகில்') : x('The truck is not close now', 'ට්‍රක් එක දැන් ළඟ නෑ', 'வண்டி இப்போது அருகில் இல்லை')}</T>
        {here && h.eta && <T s={15} h={23} center color={c.muted}>{x(`Truck #${tk?.code} will reach ${h.home.address} in about ${minsTo(h.eta)} minutes. Please place your bins at the gate now.`, `ට්‍රක් #${tk?.code} විනාඩි ${minsTo(h.eta)}කින් විතර ${h.home.address} ට එනවා. දැන් බඳුන් ගේට්ටුව ළඟට තියන්න.`, `வண்டி #${tk?.code} சுமார் ${minsTo(h.eta)} நிமிடத்தில் ${h.home.address} வரும். தொட்டிகளை வாசலில் வைக்கவும்.`)}</T>}
        <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>{w && <Tag icon={waste[w].icon ?? Leaf} tone={waste[w].tone} text={wasteName(x, w)} />}{here && h.eta && <Tag icon={Clock} bg={c.soft} fg={c.accent} text={`ETA ${clock(h.eta)}`} />}</View>
        {here && <Rules items={[[x('Waste segregated into the right bins', 'කසළ හරි බඳුන් වලට වෙන් කළා', 'கழிவு சரியான தொட்டிகளில்'), true], [x('Bins closed and placed at the gate', 'බඳුන් වහලා ගේට්ටුව ළඟ', 'மூடிய தொட்டிகள் வாசலில்'), true]]} />}
        <Btn icon={Navigation} title={x('Track Live', 'සජීවීව බලන්න', 'நேரலை')} onPress={() => router.replace('/track')} />{here && <Btn kind="line" icon={Bell} title={x('Remind me in 2 min', 'විනාඩි 2කින් මතක් කරන්න', '2 நிமிடத்தில் நினைவூட்டு')} onPress={later} />}
      </View>
    </View>
  )
}

import AsyncStorage from '@react-native-async-storage/async-storage'
import { Card, Head, LangSeg, Link, Row, Screen, Seg, SwitchRow, T, toast, Dot, useApp } from '@cleenfleet/ui'
import { router } from 'expo-router'
import { ChevronRight, Globe, Moon, Ruler, ShieldCheck, TrafficCone, Trash2, Truck } from 'lucide-react-native'
import { Platform, Pressable } from 'react-native'
import { goBack } from '../lib/auth'
import { useResident } from '../lib/data'
import { areaText } from '../lib/parts'
export default function Settings() {
  const { x, c, isDark, setDark } = useApp(), { home, prefs, setPref } = useResident()
  // Copies of old answers, kept for when there is no signal. Settings and drafts stay.
  const clear = async () => { const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith('cf.') && !k.startsWith('cf.draft.') && !['cf.lang', 'cf.dark', 'cf.sun', 'cf.prefs', 'cf.draft', 'cf.calendar', 'cf.welcomed'].includes(k)); await AsyncStorage.multiRemove(keys); toast(x('Saved data cleared', 'සුරැකි දත්ත මැකුවා', 'சேமித்த தரவு அழிக்கப்பட்டது')) }
  const row = (Icon: typeof Moon, label: string, run: () => void, first?: boolean) => <Pressable accessibilityRole="button" onPress={run} style={{ paddingTop: first ? 0 : 12, borderTopWidth: first ? 0 : 1, borderColor: c.line }}><Row><Dot icon={Icon} size={36} bg={c.greenBg} /><T f="I7" style={{ flex: 1 }}>{label}</T><ChevronRight size={17} color={c.muted} /></Row></Pressable>
  return (
    <Screen tab="profile" head={<Head chevron title={x('App Settings', 'සැකසුම්', 'அமைப்புகள்')} sub={areaText(home.data!)} back={() => goBack('/profile')} />}>
      <Card style={{ gap: 12 }}><T f="M8" s={16}>{x('Preferences', 'මනාප', 'விருப்பங்கள்')}</T><Row><Dot icon={Globe} size={36} bg={c.greenBg} /><T f="I7">{x('Language', 'භාෂාව', 'மொழி')}</T></Row><LangSeg /><Row style={{ borderTopWidth: 1, borderColor: c.line, paddingTop: 12 }}><Dot icon={Ruler} size={36} bg={c.greenBg} /><T f="I7">{x('Distance Unit', 'දුර ඒකකය', 'தூர அலகு')}</T></Row><Seg items={[{ id: 'km', label: x('Kilometers (km)', 'කිලෝමීටර්', 'கிலோமீட்டர்') }, { id: 'mi', label: x('Miles (mi)', 'සැතපුම්', 'மைல்') }]} value={prefs.miles ? 'mi' : 'km'} set={(v) => setPref({ miles: v === 'mi' })} /></Card>
      <Card style={{ gap: 12 }}><T f="M8" s={16}>{x('Map & Display', 'සිතියම සහ පෙනුම', 'வரைபடம், காட்சி')}</T><SwitchRow first icon={Moon} label={x('Dark Mode', 'අඳුරු තිරය', 'இருண்ட திரை')} on={isDark} set={setDark} />{Platform.OS !== 'web' && <SwitchRow icon={TrafficCone} label={x('Live Traffic Layer', 'වාහන තදබදය', 'போக்குவரத்து')} on={prefs.traffic} set={(traffic) => setPref({ traffic })} />}<SwitchRow icon={Truck} label={x('Auto-Follow Truck', 'ට්‍රක් එක පස්සේ යන්න', 'வண்டியைப் பின்தொடர்')} on={prefs.follow} set={(follow) => setPref({ follow })} /></Card>
      <Card style={{ gap: 12 }}><T f="M8" s={16}>{x('Data & Legal', 'දත්ත සහ නීතිමය', 'தரவு, சட்டம்')}</T>{row(Trash2, x('Clear Saved Data', 'සුරැකි දත්ත මකන්න', 'சேமித்த தரவை அழி'), clear, true)}{row(ShieldCheck, x('Privacy & Terms', 'පෞද්ගලිකත්වය', 'தனியுரிமை, விதிகள்'), () => router.push('/legal'))}</Card>
      <Link style={{ alignSelf: 'center', paddingVertical: 6 }} title={x('Notification Settings', 'දැනුම්දීම් සැකසුම්', 'அறிவிப்பு அமைப்புகள்')} onPress={() => router.push('/alerts')} />
    </Screen>
  )
}

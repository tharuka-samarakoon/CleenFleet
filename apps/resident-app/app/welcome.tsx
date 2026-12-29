import AsyncStorage from '@react-native-async-storage/async-storage'
import { art, Btn, LangSeg, Screen, T, useApp } from '@cleenfleet/ui'
import { router } from 'expo-router'
import { ArrowRight } from 'lucide-react-native'
import { useState } from 'react'
import { Image, Pressable, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

export default function Welcome() {
  const { x, c } = useApp(), safe = useSafeAreaInsets(), [i, set] = useState(0), last = i === 2
  const page = [
    [art.city, x('A Cleaner Sri Lanka Together', 'එකතු වෙලා පිරිසිදු ලංකාවක්', 'ஒன்றாகத் தூய்மையான இலங்கை'), x('Track collections, stay informed and help keep your city green.', 'කසළ ගන්න වේලාව දැනගෙන නගරය පිරිසිදුව තියාගන්න.', 'சேகரிப்பைக் கண்காணித்து உங்கள் நகரைப் பசுமையாக வைத்திருங்கள்.')],
    [art.bins, x('Know Your Pickup Schedule', 'කසළ ගන්න දවස් දැනගන්න', 'சேகரிப்பு நாட்களை அறியுங்கள்'), x('Get clear weekly dates for organic, recyclable and general waste — with reminders before the truck arrives.', 'දිරන, ප්‍රතිචක්‍රීකරණ සහ සාමාන්‍ය කසළ ගන්න දවස්, ට්‍රක් එක එන්න කලින් මතක් කිරීම් එක්ක.', 'ஈர, மறுசுழற்சி, பொதுக் கழிவு நாட்கள் — வண்டி வரும் முன் நினைவூட்டலுடன்.')],
    [art.track, x('Live Truck Tracking & Alerts', 'ට්‍රක් එක සජීවීව බලන්න', 'வண்டியை நேரலையில் பாருங்கள்'), x('See when the truck nears your street and report missed pickups in seconds.', 'ට්‍රක් එක ළං වෙනකොට දැනගන්න. කසළ ගත්තේ නැත්නම් තත්පර කිහිපයකින් කියන්න.', 'வண்டி நெருங்குவதைப் பாருங்கள்; தவறினால் நொடிகளில் புகாரளியுங்கள்.')],
  ][i] as [number, string, string]
  const leave = async () => { await AsyncStorage.setItem('cf.welcomed', '1'); router.replace('/login') }
  return (
    <Screen flat under dock={<><View style={{ flexDirection: 'row', gap: 6, justifyContent: 'center', marginBottom: 6 }}>{[0, 1, 2].map((k) => <View key={k} style={{ width: k === i ? 24 : 8, height: 8, borderRadius: 4, backgroundColor: k === i ? c.accent : c.dash }} />)}</View><Btn title={last ? x('Get Started', 'පටන් ගමු', 'தொடங்குவோம்') : x('Next', 'ඊළඟ', 'அடுத்து')} after={ArrowRight} onPress={() => (last ? leave() : set(i + 1))} /></>}>
      <Image source={page[0]} style={{ width: '100%', height: '50%' }} resizeMode="cover" />
      {!last && <Pressable accessibilityRole="button" onPress={leave} style={{ position: 'absolute', top: safe.top + 14, right: 18, minHeight: 40, borderRadius: 99, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: c.card }}><T f="I7" color={c.accent}>{x('Skip', 'මඟහරින්න', 'தவிர்')}</T></Pressable>}
      <View style={{ flex: 1, alignItems: 'center', gap: 12, paddingHorizontal: 28, paddingTop: 28 }}>
        <T f="M8" s={26} h={34} center accessibilityRole="header">{page[1]}</T><T s={15} h={23} center color={c.muted}>{page[2]}</T>
        {i === 0 && <View style={{ width: '100%', marginTop: 8 }}><LangSeg /></View>}
      </View>
    </Screen>
  )
}

import { LANGS } from '@cleenfleet/shared'
import { Card, Label, Row, Screen, signOut, SwitchRow, T, toast, useApp } from '@cleenfleet/ui'
import { router } from 'expo-router'
import { BatteryLow, Bell, Check, KeyRound, LogOut, Moon, Sun, Volume2 } from 'lucide-react-native'
import { Pressable } from 'react-native'
import { useDriver } from '../lib/data'
import { B, Bar, Chip, Tap } from '../lib/parts'

export default function Settings() {
  const { x, c, lang, setLang, isDark, setDark, sun, setSun } = useApp(), d = useDriver(), p = d.prefs
  const out = () => (d.waiting ? toast(x(`${d.waiting} stops are not sent yet`, `නැවතුම් ${d.waiting}ක් තාම යැව්වේ නෑ`, `${d.waiting} அனுப்பப்படவில்லை`), undefined, x('Wait for signal first', 'සිග්නල් එනකල් ඉන්න', 'சிக்னலுக்குக் காத்திருங்கள்'), true) : signOut())
  return (
    <Screen tab="profile" head={<Bar to="/profile" title={x('Driver settings', 'සැකසුම්', 'அமைப்புகள்')} sub={`${d.w!.me.full_name} · ${d.w!.driver.code}`} chip={<Chip icon={Check} text={x('Saved', 'සුරැකුවා', 'சேமிக்கப்பட்டது')} />} />} dock={<B kind="red" icon={LogOut} disabled={d.active} title={d.active ? x('End shift before logging out', 'මුලින් වැඩ අවසන් කරන්න', 'முதலில் பணியை முடிக்கவும்') : x('Log out', 'ඉවත් වෙන්න', 'வெளியேறு')} onPress={out} />}>
      <Label>{x('Driving', 'රිය පැදවීම', 'ஓட்டுதல்')}</Label>
      <Card style={{ gap: 12 }}>
        <SwitchRow go first icon={Volume2} label={x('Spoken next stop', 'ඊළඟ නැවතුම කතා කරලා', 'குரல் வழிகாட்டல்')} sub={x('Says the next stop while driving', 'ඊළඟ නැවතුමේ නම කියනවා', 'அடுத்த நிறுத்தத்தைச் சொல்லும்')} on={p.voice} set={(v) => d.setPref('voice', v)} />
        <SwitchRow go icon={Sun} label={x('High-contrast sunlight mode', 'අව්වට පැහැදිලි තිරය', 'வெயிலில் தெளிவான திரை')} sub={x('Easier to read in bright sun', 'අව්වේදී ලේසියෙන් පේනවා', 'வெயிலில் எளிதாகப் படிக்கலாம்')} on={sun} set={setSun} />
        <SwitchRow go icon={Bell} label={x('Stop reminders', 'නැවතුම් මතක් කිරීම', 'நிறுத்த நினைவூட்டல்')} sub={x('Alert 100 m before each stop', 'මීටර් 100ක් තියෙද්දි කියනවා', '100 மீ முன் எச்சரிக்கை')} on={p.remind} set={(v) => d.setPref('remind', v)} />
        <SwitchRow go icon={BatteryLow} label={x('Battery saver', 'බැටරි සේවර්', 'பேட்டரி சேமிப்பு')} sub={x('Fewer map updates below 20%', '20%ට අඩු වුණාම ස්ථානය අඩුවෙන් යවනවා', '20% க்கு கீழ் குறைவான புதுப்பிப்பு')} on={p.saver} set={(v) => d.setPref('saver', v)} />
        <SwitchRow go icon={Moon} label={x('Dark mode', 'අඳුරු තේමාව', 'இருண்ட பயன்முறை')} sub={x('For early mornings and nights', 'උදේ පාන්දරට සහ රෑට', 'அதிகாலை, இரவுக்கு')} on={isDark && !sun} set={(v) => { setDark(v); if (v) setSun(false) }} />
      </Card>
      <Label>{x('Language', 'භාෂාව', 'மொழி')}</Label>
      <Row gap={8}>{LANGS.map(([id, l]) => { const on = id === lang; return <Pressable key={id} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={l} onPress={() => setLang(id)} style={{ flex: 1, height: 44, borderRadius: 12, borderWidth: 1, borderColor: on ? c.brand : c.line, backgroundColor: on ? c.brand : c.card, alignItems: 'center', justifyContent: 'center' }}><T f="I7" color={on ? c.onBrand : c.ink}>{l}</T></Pressable> })}</Row>
      <Tap icon={KeyRound} title={x('Change password', 'මුරපදය වෙනස් කරන්න', 'கடவுச்சொல்லை மாற்று')} onPress={() => router.push('/password')} />
    </Screen>
  )
}

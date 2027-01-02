import AsyncStorage from '@react-native-async-storage/async-storage'
import { clock } from '@cleenfleet/shared'
import type { Complaint } from '@cleenfleet/types'
import { Btn, Card, Empty, Link, Loading, Place, Row, Screen, Seg, Sheet, T, Tag, usePhoto, useApp } from '@cleenfleet/ui'
import { router, useFocusEffect } from 'expo-router'
import { ArrowRight, Calendar, Check, ChevronLeft, CircleHelp, Inbox, MapPin, Plus, Save, Trash2 } from 'lucide-react-native'
import { useCallback, useState } from 'react'
import { Image, Pressable, View } from 'react-native'
import { goBack } from '../lib/auth'
import { useResident } from '../lib/data'
import { dayMonth } from '../lib/dates'
import { issueName, issueState, wasteName } from '../lib/looks'
import { areaText, Offline } from '../lib/parts'

const over = (r: Complaint) => ['resolved', 'closed'].includes(r.status)
export default function Reports() {
  const { x, c } = useApp(), { reports, home, userId } = useResident(), [k, setK] = useState<'all' | 'open' | 'done'>('all'), [how, setHow] = useState(false), [draft, setDraft] = useState(false), all = reports.data
  useFocusEffect(useCallback(() => {
    let active = true
    AsyncStorage.getItem(`cf.draft.${userId}`).then((v) => { if (active) setDraft(!!v) })
    return () => { active = false }
  }, [userId]))
  const list = (all ?? []).filter((r) => k === 'all' || over(r) === (k === 'done')), n = (f: (r: Complaint) => boolean) => all?.filter(f).length ?? 0
  return (
    <Screen tab="reports" strip={<Offline />} head={<View style={{ backgroundColor: c.card, borderBottomWidth: 1, borderColor: c.line, paddingLeft: 12, paddingRight: 20, paddingTop: 10, paddingBottom: 14, gap: 4 }}>
      <Row gap={4}><Pressable accessibilityRole="button" accessibilityLabel={x('Back', 'ආපහු', 'பின்')} hitSlop={8} onPress={() => goBack('/')} style={{ width: 36, height: 40, alignItems: 'center', justifyContent: 'center' }}><ChevronLeft size={21} color={c.ink} /></Pressable><T f="M8" s={20} accessibilityRole="header" style={{ flex: 1 }}>{x('My Reports', 'මගේ පැමිණිලි', 'என் புகார்கள்')}</T><Btn h={36} r={99} s={13} icon={Plus} title={x('New report', 'අලුත්', 'புதியது')} onPress={() => router.push('/report')} /></Row><View style={{ paddingLeft: 8 }}><Place text={areaText(home.data!)} /></View></View>}>
      <Seg items={[{ id: 'all', label: `${x('All', 'ඔක්කොම', 'அனைத்தும்')} (${n(() => true)})` }, { id: 'open', label: `${x('Pending', 'විසඳා නෑ', 'நிலுவை')} (${n((r) => !over(r))})` }, { id: 'done', label: `${x('Resolved', 'විසඳුවා', 'தீர்ந்தவை')} (${n(over)})` }]} value={k} set={setK} />
      {draft && <Card onPress={() => router.push('/report')} label={x('Unsent draft', 'නොයැවූ කෙටුම්පත', 'அனுப்பாத வரைவு')} style={{ borderColor: c.amber }}><Row><Save size={19} color={c.amber} /><T f="I7" style={{ flex: 1 }}>{x('You have an unsent report', 'නොයැවූ පැමිණිල්ලක් තියෙනවා', 'அனுப்பாத புகார் உள்ளது')}</T><ArrowRight size={17} color={c.amber} /></Row></Card>}
      {!all ? <Loading /> : !list.length ? <Empty icon={Inbox} title={x('No reports yet', 'තාම පැමිණිලි නෑ', 'புகார்கள் இல்லை')} text={x('When you report a missed collection or an overflowing bin, you can follow its progress here.', 'පැමිණිල්ලක් කළාම මෙතනින් තත්ත්වය බලන්න පුළුවන්.', 'நீங்கள் அளிக்கும் புகாரின் முன்னேற்றத்தை இங்கே பார்க்கலாம்.')}><Btn icon={Plus} title={x('Report an Issue', 'පැමිණිල්ලක් කරන්න', 'புகார் அளி')} onPress={() => router.push('/report')} /><Link style={{ alignSelf: 'center' }} icon={CircleHelp} title={x('How reporting works', 'වෙන්නේ කොහොමද?', 'எப்படி வேலை செய்கிறது')} onPress={() => setHow(true)} /></Empty> : list.map((r) => <Item key={r.id} r={r} />)}
      <Sheet open={how} close={() => setHow(false)} title={x('How reporting works', 'වෙන්නේ කොහොමද?', 'எப்படி வேலை செய்கிறது')}>{[x('You choose the problem and add a photo.', 'ප්‍රශ්නය තෝරලා ඡායාරූපයක් දානවා.', 'பிரச்சினையைத் தேர்ந்து படம் சேர்க்கிறீர்கள்.'), x('The council supervisor sends a crew.', 'සභා අධීක්ෂක කණ්ඩායමක් එවනවා.', 'சபை மேற்பார்வையாளர் குழுவை அனுப்புகிறார்.'), x('You get a message when it is fixed, and can reopen it if it is not.', 'හරි ගියාම පණිවිඩයක් එනවා. හරි ගියේ නැත්නම් ආයෙ අරින්න පුළුවන්.', 'சரியானதும் செய்தி வரும்; சரியாகாவிட்டால் மீண்டும் திறக்கலாம்.')].map((s, i) => <Row key={s}><View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: c.soft, alignItems: 'center', justifyContent: 'center' }}><T f="I7" color={c.accent}>{i + 1}</T></View><T s={15} style={{ flex: 1 }}>{s}</T></Row>)}<Btn title={x('Got it', 'හරි', 'சரி')} onPress={() => setHow(false)} /></Sheet>
    </Screen>
  )
}
function Item({ r }: { r: Complaint }) {
  const { x, c, lang } = useApp(), [text, tone] = issueState(x, r.status), uri = usePhoto(r.photo_path), done = over(r)
  const needsRating = r.status === 'resolved' && !r.confirmed
  const action = needsRating ? x('Rate service', 'අගය දෙන්න', 'மதிப்பிடு') : done ? x('View details', 'විස්තර', 'விவரம்') : x('Track status', 'තත්ත්වය', 'நிலை')
  const open = () => router.push({ pathname: '/complaint/[id]', params: { id: r.id } }), row = (Icon: typeof Check, s: string) => <Row gap={8}><Icon size={15} color={c.muted} /><T s={13} color={c.muted} style={{ flex: 1 }}>{s}</T></Row>
  return <Card onPress={open} label={`${r.code} ${text} ${action}`} style={{ gap: 7 }}>
    <View style={{ flexDirection: 'row', gap: 8 }}><T f="M8" s={16} style={{ flex: 1 }}>#{r.code} • {r.other || issueName(x, r.type)}</T><Tag tone={tone} icon={done ? Check : undefined} dot={!done} text={text} /></View>
    {row(Calendar, `${dayMonth(lang, r.created_at, true)}, ${clock(r.created_at)}`)}{row(MapPin, r.address)}{!done && r.waste && row(Trash2, wasteName(x, r.waste))}
    <Row style={{ paddingTop: 6 }}>{uri && <Image source={{ uri }} style={{ width: 40, height: 40, borderRadius: 8 }} accessibilityLabel={x('Photo', 'ඡායාරූපය', 'படம்')} />}<T s={12} color={c.muted} style={{ flex: 1 }}>{done && r.resolved_at ? ` ${dayMonth(lang, r.resolved_at)}, ${clock(r.resolved_at)}` : ''}</T><T f="I7" s={13} color={c.accent}>{action}</T><ArrowRight size={15} color={c.accent} /></Row>
  </Card>
}

import { must } from '@cleenfleet/shared'
import { db, getPhoto, Link, Row, Screen, sendPhoto, T, useAct, useApp } from '@cleenfleet/ui'
import { Redirect, router } from 'expo-router'
import { Camera, CircleCheck, RotateCcw, ScanFace, ShieldCheck, User } from 'lucide-react-native'
import { useState } from 'react'
import { Image, View } from 'react-native'
import { Verify } from '../lib/Verify'
import { useDriver } from '../lib/data'
import { B, Bar, Chip, Tap } from '../lib/parts'

/** A photo of the day. The supervisor compares it with the driver, nothing is matched by a machine. */
export default function Face() {
  // Keep the successful check in this screen only. A URL cannot supply it.
  const [method, setMethod] = useState<'password' | 'fingerprint' | null>(null)
  const { w, trip } = useDriver()
  if (trip || !w?.route || !w.truck || w.check?.status === 'passed') return <Redirect href="/" />
  if (w.check?.status === 'waiting') return <Redirect href="/verified" />
  if (!method) return <Verify verified={setMethod} />
  return <Photo method={method} />
}

function Photo({ method }: { method: 'password' | 'fingerprint' }) {
  const { x } = useApp(), d = useDriver(), [uri, setUri] = useState<string | null>(null), [busy, act] = useAct()
  const shoot = () => act('shoot', async () => { const p = await getPhoto('camera', 800); if (p) setUri(p) })
  const save = (photo: string | null) => act(photo ? 'save' : 'skip', async () => { await must(db.rpc('check_in', { p_method: method, p_photo: photo ? await sendPhoto(d.userId, photo) : null })); await d.reload() })
  const corner = (v: 'top' | 'bottom', h: 'left' | 'right') => <View style={{ position: 'absolute', [v]: 22, [h]: 40, width: 26, height: 26, borderColor: '#fff', [v === 'top' ? 'borderTopWidth' : 'borderBottomWidth']: 3, [h === 'left' ? 'borderLeftWidth' : 'borderRightWidth']: 3 }} />
  return (
    <Screen gap={12} head={<Bar title={x('Facial verification', 'මුහුණ තහවුරු කිරීම', 'முகச் சரிபார்ப்பு')} sub={`${x('Step 2 of 2', 'පියවර 2/2', 'படி 2/2')} · ${d.w!.me.full_name}`} chip={<Chip tone="blue" icon={Camera} text={x('Camera', 'කැමරාව', 'கேமரா')} />} />}
      dock={uri ? <><B icon={ShieldCheck} title={x('Confirm & continue', 'හරි, ඉදිරියට', 'உறுதிசெய்து தொடர்')} busy={busy === 'save'} onPress={() => save(uri)} /><B kind="plain" icon={RotateCcw} title={x('Retake', 'ආයෙ ගන්න', 'மீண்டும் எடு')} onPress={shoot} /></> : <B icon={Camera} title={x('Take face photo', 'ඡායාරූපය ගන්න', 'முகப் படம் எடு')} busy={busy === 'shoot'} onPress={shoot} />}>
      <View style={{ height: 330, borderRadius: 18, backgroundColor: '#0f172a', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        {corner('top', 'left')}{corner('top', 'right')}{corner('bottom', 'left')}{corner('bottom', 'right')}
        <View style={{ width: 188, height: 238, borderRadius: 110, borderWidth: 2.5, borderStyle: 'dashed', borderColor: '#22c55e', backgroundColor: '#12262b', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', marginBottom: 18 }}>{uri ? <Image source={{ uri }} style={{ width: 188, height: 238 }} accessibilityLabel={x('Your photo', 'ඔබේ ඡායාරූපය', 'உங்கள் படம்')} /> : <User size={92} strokeWidth={1.5} color="#64748b" />}</View>
        <Row gap={6} style={{ position: 'absolute', bottom: 16 }}><ScanFace size={16} color="#22c55e" /><T f="I7" s={13} color="#fff">{uri ? x('Photo ready', 'ඡායාරූපය හරි', 'படம் தயார்') : x('Keep your face inside the frame', 'මුහුණ රාමුව ඇතුළේ තියන්න', 'முகத்தைச் சட்டத்திற்குள் வைக்கவும்')}</T></Row>
      </View>
      <Tap icon={CircleCheck} title={x('Employee ID', 'සේවක අංකය', 'பணியாளர் எண்')} sub={`${d.w!.driver.code} · ${method === 'fingerprint' ? x('fingerprint', 'ඇඟිලි සලකුණ', 'கைரேகை') : x('password', 'මුරපදය', 'கடவுச்சொல்')}`} right={<Chip text={x('Passed', 'හරි', 'சரி')} />} />
      <Tap icon={ScanFace} title={x('Face photo', 'මුහුණේ ඡායාරූපය', 'முகப் படம்')} sub={x('Your supervisor checks it today', 'අධීක්ෂක අද බලනවා', 'மேற்பார்வையாளர் இன்று பார்ப்பார்')} right={<Chip tone={uri ? 'green' : 'blue'} text={uri ? x('Ready', 'හරි', 'தயார்') : x('Needed', 'ඕනෑ', 'தேவை')} />} />
      {!uri && <Link style={{ alignSelf: 'center', paddingVertical: 4 }} s={13} title={busy === 'skip' ? '…' : x("Camera isn't working", 'කැමරාව වැඩ නෑ', 'கேமரா வேலை செய்யவில்லை')} onPress={() => save(null)} />}
    </Screen>
  )
}

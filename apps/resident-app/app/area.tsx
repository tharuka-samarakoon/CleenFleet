import { must } from '@cleenfleet/shared'
import { Btn, db, Head, Screen, signOut, Tag, toast, useAct, useApp } from '@cleenfleet/ui'
import { router } from 'expo-router'
import { useState } from 'react'
import { AreaForm, type Area } from '../lib/AreaForm'
import { goBack } from '../lib/auth'
import { useResident } from '../lib/data'
import { areaText } from '../lib/parts'
/** Also the first page for an account that has no street yet. */
export default function AreaPage() {
  const { x, c } = useApp(), { home } = useResident(), h = home.data!, fresh = h.needs_home, [a, set] = useState<Area | null>(null), [busy, act] = useAct()
  const save = () => act('save', async () => { await must(db.rpc('set_home', { p_stop: a!.stop, p_address: a!.address, p_lat: a!.lat, p_lng: a!.lng })); await home.reload(); toast(x('Area saved', 'ප්‍රදේශය සුරැකුවා', 'பகுதி சேமிக்கப்பட்டது')); if (fresh) router.replace('/'); else goBack('/profile') })
  return <Screen tab={fresh ? undefined : 'profile'} head={<Head title={x('My Collection Area', 'මගේ ප්‍රදේශය', 'என் பகுதி')} back={fresh ? () => signOut() : () => goBack('/profile')} right={fresh ? undefined : <Tag line fg={c.accent} text={areaText(h)} />} />} dock={<Btn title={x('Save Area', 'සුරකින්න', 'பகுதியைச் சேமி')} disabled={!a} busy={busy === 'save'} onPress={save} />}><AreaForm now={fresh ? undefined : { stop: h.stop.id, ...h.home }} set={set} /></Screen>
}

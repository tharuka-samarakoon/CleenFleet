'use client'
import { Camera, Check, MessageCircle, Navigation, Send, Truck, User } from 'lucide-react'
import { useParams, useRouter } from 'next/navigation'
import { useState } from 'react'
import { db, useLive } from '@/lib/db'
import { useDesk } from '@/lib/desk'
import { Map, truckPins } from '@/lib/Map'
import { loadReport, ReportCard, slotText } from '@/lib/report'
import { at, due, km, typeOf, when } from '@/lib/types'
import { Btn, done, Dot, Loading, Menu, Nothing, Steps, SwitchLine, Tag, toast, Top, useAct } from '@/lib/ui'

/** Four one-hour visits between 07:00 and 17:00, starting an hour from now. */
function visits() { const out: Date[] = [], d = new Date(); d.setHours(d.getHours() + 2, 0, 0, 0); while (out.length < 4) { if (d.getHours() < 7) d.setHours(7); if (d.getHours() > 16) { d.setDate(d.getDate() + 1); d.setHours(7) } out.push(new Date(d)); d.setHours(d.getHours() + 2) } return out }
export default function FollowUp() {
  const { id } = useParams<{ id: string }>(), router = useRouter(), { fleet, reload: refresh, canEdit } = useDesk(), [busy, act] = useAct(), [slots] = useState(visits), [slot, setSlot] = useState(0), [crew, setCrew] = useState(''), [note, setNote] = useState(''), [tell, setTell] = useState(true), [proof, setProof] = useState(true), [again, setAgain] = useState(false)
  const { data: r, error, reload } = useLive(`follow-${id}`, () => loadReport(id), ['complaints'])
  if (!r) return <Loading error={error} />
  const route = fleet.find((f) => f.route_id === r.route_id), first = r.who?.full_name.split(' ')[0] || 'The resident', [left, tone] = due(r), sub = `${r.code} · ${typeOf(r)} · ${r.address}`

  if (r.status === 'resolved' || r.status === 'closed') return <><Top over="Follow-ups" title="Follow-up finished" sub={sub} back="/followups" /><div className="body"><section className="card"><Nothing icon={Check} title="This report is closed" /><Btn href={`/complaints/${r.id}`}>Open the report</Btn></section></div></>

  if (r.status === 'assigned' && !again) { const f = fleet.find((x) => x.route_id === r.assigned_route), live = f?.status === 'active' && f.lat != null, away = live && r.lat != null ? km([{ lat: f.lat!, lng: f.lng! }, { lat: r.lat, lng: r.lng! }]) : null; return <>
    <Top over="Follow-ups" title="Follow-up dispatched" sub={sub} back="/followups"><Tag tone={tone === 'grey' ? 'blue' : tone}>{left}</Tag></Top>
    <div className="body"><div className="cols c420">
      <section className="card tall"><div className="row" style={{ gap: 16 }}><Dot icon={Check} size="big" tone="green" /><div><h3 style={{ fontSize: 24 }}>{r.crew_truck ?? 'The crew'} will go back</h3><p className="muted">{r.crew_driver ?? 'The driver'} has this stop in the driver app{r.assigned_at ? ` since ${at(r.assigned_at)}` : ''}.</p></div></div>
        <div className="table-kv"><div><span>Report</span><b>{r.code} · {typeOf(r)}</b></div><div><span>Truck & driver</span><b>{r.crew_truck ?? '—'} · {r.crew_driver ?? '—'}</b></div><div><span>Time slot</span><b>{slotText(r)}</b></div>{r.crew_note && <div><span>Note for the crew</span><b>{r.crew_note}</b></div>}<div><span>Photo proof</span><b>{r.need_proof ? 'Needed before the driver can close it' : 'Not needed'}</b><Tag tone={r.need_proof ? 'green' : 'grey'}>{r.need_proof ? 'On' : 'Off'}</Tag></div></div>
        <div className="foot wrap">{f && <Btn icon={Navigation} href={`/fleet?route=${f.route_id}`}>Track {f.truck} live</Btn>}<Btn kind="plain" href="/followups">Back to queue</Btn>{canEdit && <><Btn kind="plain" onClick={() => setAgain(true)}>Change</Btn><Btn kind="plain" href={`/complaints/${r.id}`}>Close the report</Btn></>}</div></section>
      <section className="card tall"><div className="row between"><h2>Live preview</h2><Tag tone={live && !f.stale ? 'green' : 'grey'}>{live ? f.stale ? 'No signal' : 'GPS live' : 'Not on the road'}</Tag></div>
        {live ? <Map fit={`${r.id}${f.route_id}`} pins={[...truckPins([f]), ...(r.lat != null ? [{ id: 'home', lat: r.lat, lng: r.lng!, kind: 'mark' as const, label: r.address.split(',')[0] }] : [])]} /> : <img className="pic" src="/ob-track.webp" alt="" />}
        {f && live && <div className="stats3"><span><b>{away == null ? '–' : `${away.toFixed(1)} km`}</b><small>Straight line</small></span><span><b>{f.total - f.collected - f.missed}</b><small>Stops left</small></span><span><b>{f.seen_at ? at(f.seen_at) : '–'}</b><small>Last signal</small></span></div>}
        <b>What happens next</b><Steps items={[{ title: 'Follow-up dispatched', text: `${r.assigned_at ? when(r.assigned_at) : ''}${r.handled_by ? ` · by ${r.handled_by}` : ''}`, state: 'done' }, { title: 'Driver arrives', text: slotText(r), state: 'now' }, ...(r.need_proof ? [{ title: 'Photo proof uploaded', text: 'The driver marks it collected' }] : []), { title: 'Report closed', text: 'The resident can rate the service' }]} /></section>
    </div></div>
  </> }

  const crews = fleet.filter((f) => f.driver && f.truck), f = crews.find((c) => c.route_id === crew) ?? crews.find((c) => c.route_id === (r.assigned_route ?? r.route_id)) ?? crews[0]
  const immediate = slot === -1, unavailable = immediate && f?.status !== 'active'
  const send = () => act('go', async () => {
    if (!f || unavailable) return
    const s = immediate ? null : slots[slot], e = s && new Date(s.getTime() + 36e5)
    await done(db.rpc('handle_complaint', { p_id: r.id, p_action: 'assign', p_route: f.route_id, p_note: note.trim() || null, p_start: s?.toISOString() ?? null, p_end: e?.toISOString() ?? null, p_proof: proof, p_tell: tell })); await reload(); refresh(); setAgain(false); toast('Follow-up dispatched', `${f.driver} was told in the app`) })
  return <>
    <Top over="Follow-ups" title="Schedule follow-up" sub={sub} back="/followups"><Tag tone={tone === 'grey' ? 'blue' : tone}>{tone === 'red' ? left : `Due in ${left.replace(' left', '')}`}</Tag></Top>
    <div className="body"><div className="cols form"><ReportCard r={r} route={route} />
      <section className="card tall"><h3>Follow-up pickup</h3>
        {f ? <><div className="two"><div className="field">Truck<Menu label="Truck" wide={{ icon: Truck, sub: `Route ${f.code} · ${f.ward}` }} items={crews.map((c) => ({ id: c.route_id, name: `${c.truck} · ${c.model}` }))} value={f.route_id} set={setCrew} /></div><div className="field">Driver<Menu label="Driver" wide={{ icon: User, sub: f.status === 'active' ? `On route · ${f.total - f.collected - f.missed} stops left` : 'Not on the road now' }} items={crews.map((c) => ({ id: c.route_id, name: `${c.driver} · ${c.driver_code}` }))} value={f.route_id} set={setCrew} /></div></div>
          <div className="field">Time slot<div className="slots">
            {f.status === 'active' && <button style={{ gridColumn: '1 / -1' }} type="button" aria-pressed={immediate} onClick={() => setSlot(-1)}><b>Dispatch now</b><small>Next hour · crew on route</small></button>}
            {slots.map((s, i) => <button key={i} type="button" aria-pressed={slot === i} onClick={() => setSlot(i)}><small>{s.toDateString() === new Date().toDateString() ? 'Today' : s.toDateString() === new Date(Date.now() + 864e5).toDateString() ? 'Tomorrow' : s.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' })}</small><b>{at(s.toISOString())} – {at(new Date(s.getTime() + 36e5).toISOString())}</b></button>)}</div>{unavailable && <small>This crew is off route. Select a time slot.</small>}</div>
          <label className="field">Note for the crew<span className="box"><textarea value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Bins are at the blue gate." /></span></label>
          <SwitchLine icon={MessageCircle} title="Notify resident" text={`${first} sees the time slot in the app.`} on={tell} set={setTell} /><SwitchLine icon={Camera} title="Require photo proof" text="The driver must add a photo before marking it collected." on={proof} set={setProof} />
          <div className="foot right"><Btn kind="plain" onClick={() => (again ? setAgain(false) : router.back())}>Cancel</Btn><Btn icon={Send} disabled={!canEdit || unavailable} busy={busy === 'go'} onClick={send}>Dispatch follow-up</Btn></div></>
          : <><Nothing icon={Truck} title="No crew is ready" text="Put a truck and a driver on a route first." /><Btn href="/assignments">Open assignments</Btn></>}</section>
    </div></div>
  </>
}

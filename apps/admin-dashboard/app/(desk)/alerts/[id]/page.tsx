'use client'
import { must } from '@cleenfleet/shared'
import type { Handover, PickupLog, Stop } from '@cleenfleet/types'
import { ArrowLeft, ArrowRight, BadgeCheck, CircleCheck, ClipboardList, IdCard, Map, Phone, ScanFace, ShieldCheck, TriangleAlert, User, Users, X } from 'lucide-react'
import { useParams } from 'next/navigation'
import { useState } from 'react'
import { free, loadCrew } from '@/lib/crew'
import { db, useLive } from '@/lib/db'
import { useDesk } from '@/lib/desk'
import { at, day, km, when } from '@/lib/types'
import { Btn, done, Dot, Face, FormDialog, Loading, Menu, Photo, Tag, toast, Top, useAct } from '@/lib/ui'

export default function HandoverPage() {
  const { id } = useParams<{ id: string }>(), { fleet, reload: refresh, canEdit } = useDesk(), [busy, act] = useAct(), [pick, setPick] = useState(''), [reject, setReject] = useState(false)
  const { data, error, reload } = useLive(`handover-${id}-${fleet.length}`, async () => {
    const h = await must<Handover>(db.from('handovers').select('*').eq('id', id).single()), book = await loadCrew(fleet)
    const [stops, logs, homes] = await Promise.all([must<Stop[]>(db.from('route_stops').select('id,route_id,seq,name,lat,lng').eq('route_id', h.route_id).order('seq')), h.trip_id ? must<PickupLog[]>(db.from('pickup_logs').select('*').eq('trip_id', h.trip_id)) : [], must<{ id: string }[]>(db.from('residents').select('id').eq('route_id', h.route_id))])
    return { h, book, stops, logs, homes: homes.length }
  }, ['handovers', 'driver_checks'])
  if (!data) return <Loading error={error} />
  const { h, book, stops, logs, homes } = data, f = fleet.find((x) => x.route_id === h.route_id), from = book.drivers.find((d) => d.id === h.from_driver), options = book.drivers.filter(free), to = h.to_driver ? book.drivers.find((d) => d.id === h.to_driver) : options.find((d) => d.id === pick) ?? options.find((d) => d.check) ?? options[0]
  const left = stops.filter((s) => !logs.some((l) => l.stop_id === s.id)), next = left[0], back = <Btn kind="plain" icon={ArrowLeft} href="/alerts">Back to alerts</Btn>
  const decide = (ok: boolean) => done(db.rpc('decide_handover', { p_id: h.id, p_driver: ok ? to!.id : null, p_ok: ok })).then(async () => { await Promise.all([reload(), refresh()]) })
  const check = (ok: boolean) => act('check', async () => { await done(db.rpc('decide_check', { p_id: to!.check!.id, p_ok: ok })); await reload(); toast(ok ? 'Photo accepted' : 'Photo rejected', to!.name, ok ? undefined : 'warn') })

  if (h.status !== 'waiting') { const ok = h.status === 'approved'; return <>
    <Top over="Safety › Live alerts" title={ok ? 'Handover approved' : 'Handover rejected'} sub={`Receipt ${h.code} · ${h.decided_by ?? ''} · ${h.decided_at ? when(h.decided_at) : ''}`}>{back}</Top>
    <div className="body"><div className="cols">
      <section className="card tall center" style={{ alignContent: 'center' }}><Dot icon={ok ? CircleCheck : X} size="big" tone={ok ? 'green' : 'red'} /><h3 style={{ fontSize: 26 }}>{ok ? `${to?.name} is now driving ${f?.truck}` : 'The route stays with its driver'}</h3><p className="muted" style={{ maxWidth: 420 }}>{ok ? `Route ${f?.code} continues${next ? ` from stop ${next.seq}, ${next.name}` : ''}. Residents keep their ETA and see the truck moving again.` : 'Call the driver, or start a new handover from Live alerts.'}</p>
        <div className="receipt lines kv"><div><span className="muted">Receipt</span><b>{h.code}</b></div><div><span className="muted">Decided by</span><b>{h.decided_by}</b></div><div><span className="muted">Time</span><b>{h.decided_at && when(h.decided_at)}</b></div><div><span className="muted">Driver</span><b>{from?.code}{to && ok ? ` → ${to.code}` : ''}</b></div><div><span className="muted">Truck</span><b>{f?.truck} · {f?.plate}</b></div><div><span className="muted">Status</span><Tag tone={ok ? 'green' : 'red'}>{ok ? 'Active' : 'Rejected'}</Tag></div></div>
        <div className="row"><Btn icon={ArrowLeft} href="/alerts">Back to live alerts</Btn><Btn kind="plain" icon={Map} href={`/fleet?route=${h.route_id}`}>Open fleet monitoring</Btn></div></section>
      <section className="card tall"><div><h2>Who was notified</h2><small>Sent in the app at {h.decided_at && at(h.decided_at)}</small></div><div className="lines">{ok && to && <div><Dot icon={Phone} /><span className="grow"><b>{to.name}</b><small>Route and stop list are in the driver app</small></span><Tag tone="green">Sent</Tag></div>}<div><Dot icon={User} /><span className="grow"><b>{from?.name}</b><small>Result of the handover</small></span><Tag tone="green">Sent</Tag></div><div><Dot icon={ClipboardList} /><span className="grow"><b>Council record</b><small>Saved as {h.code}</small></span><Tag tone="green">Saved</Tag></div></div>
        <div className="foot"><div className="note green"><ShieldCheck /><span>Every handover is stored, so the council can see who drove each route.</span></div></div></section>
    </div></div></> }

  const licence = to?.licence_until ? new Date(to.licence_until) > new Date() : null, crew = f?.crew?.length ? f.crew.length : book.crew.filter((c) => c.route_id === h.route_id).length
  const row = (icon: typeof IdCard, a: string, b: string, tag: string, tone: 'green' | 'amber' | 'red' | 'grey') => <div><Dot icon={icon} tone={tone === 'grey' ? undefined : tone} /><span className="grow"><b>{a}</b><small>{b}</small></span><Tag tone={tone}>{tag}</Tag></div>
  const events: [string | null, string, string, string][] = [[f?.started_at ?? null, 'Shift started', `${from?.name} · ${f?.truck}`, '#16a34a'], [f?.seen_at ?? null, `Last signal from ${f?.truck ?? f?.code}`, logs.length ? `${logs.length} of ${stops.length} stops marked` : 'No stop marked yet', '#dc2626'], [h.created_at, 'Handover requested', h.reason || `By ${from?.name}`, '#1d4ed8'], [to?.check?.created_at ?? null, `${to?.name} signed in`, to?.check?.photo_path ? 'With a face photo' : 'Without a photo', '#16a34a']]
  return <>
    <Top over="Safety › Live alerts" title={`Driver handover · ${f?.truck ?? f?.code}`} sub={`Route ${f?.code} · requested ${when(h.created_at)}`}>{back}</Top>
    <div className="body"><div className="cols">
      <section className="card tall"><div className="row between"><div><h2>Handover request</h2><small>{h.reason || 'Another driver takes over the route'}</small></div><Tag tone="amber">Waiting for you</Tag></div>
        <div className="note quiet row" style={{ alignItems: 'center' }}><Face name={from?.name} photo={from?.photo} /><span><b>{from?.name}</b><small>{from?.code} · hands over</small></span><Dot icon={ArrowRight} /><Face name={to?.name} photo={to?.photo} /><span className="grow"><b>{to?.name ?? 'No free driver'}</b><small>{to ? `${to.code} · replacement driver` : 'Every driver has a route or is on leave'}</small></span>{options.length > 1 && <Menu label="Replacement driver" items={options.map((d) => ({ id: d.id, name: `${d.name} · ${d.code}` }))} value={to?.id ?? ''} set={setPick} />}<Tag tone="blue">Same truck · {f?.truck}</Tag></div>
        {to && <><span className="cap">Identity checks · {to.name}</span><div className="lines">
          {row(IdCard, 'Employee ID', `${to.code} · active council driver`, 'Passed', 'green')}
          {row(BadgeCheck, 'Driving licence', `${to.licence}${to.licence_until ? ` · valid to ${day(to.licence_until)}` : ' · no end date saved'}`, licence == null ? 'Check' : licence ? 'Passed' : 'Expired', licence == null ? 'amber' : licence ? 'green' : 'red')}
          {row(ScanFace, 'Face photo today', !to.check ? 'Has not signed in today' : to.check.photo_path ? `Sent ${at(to.check.created_at)} · compare it with the driver` : `Signed in ${at(to.check.created_at)} without a photo`, to.check?.status === 'passed' ? 'Passed' : to.check?.status === 'failed' ? 'Rejected' : to.check ? 'Needs review' : 'Missing', to.check?.status === 'passed' ? 'green' : to.check?.status === 'failed' ? 'red' : 'amber')}
          {row(Users, 'Crew', `${crew} on this truck`, crew ? 'On board' : 'None', crew ? 'green' : 'amber')}</div>
          {to.check?.photo_path && to.check.status === 'waiting' && <div className="row"><div style={{ width: 180 }}><Photo path={to.check.photo_path} alt={`Check-in photo of ${to.name}`} fallback="/truck-photo.webp" /></div>{canEdit && <><Btn small kind="line" busy={busy === 'check'} onClick={() => check(true)}>It is {to.name.split(' ')[0]}</Btn><Btn small kind="plain" busy={busy === 'check'} onClick={() => check(false)}>Not the same person</Btn></>}</div>}</>}
        <span className="cap">Route handed over</span><div className="lines kv"><div><span className="muted">Route</span><b>{f?.code} · {f?.area}</b></div><div><span className="muted">Resume from</span><b>{next ? `Stop ${next.seq} · ${next.name}` : 'Every stop is marked'}</b></div><div><span className="muted">Remaining</span><b>{left.length} stops · {km(left).toFixed(1)} km</b></div><div><span className="muted">Homes on this route</span><b>{homes}</b></div></div>
        {canEdit && <div className="foot wrap"><Btn className="fill" icon={ShieldCheck} disabled={!to} busy={busy === 'ok'} onClick={() => act('ok', async () => { await decide(true); toast('Handover approved', `${to!.name} has the route`) })}>Approve handover</Btn>{from?.phone && <Btn kind="plain" icon={Phone} href={`tel:${from.phone.replace(/\s/g, '')}`}>Call driver</Btn>}<Btn kind="plain" icon={X} onClick={() => setReject(true)}>Reject</Btn></div>}</section>
      <section className="card tall"><div><h2>Timeline</h2><small>What happened on Route {f?.code} today</small></div>
        <div className="stack" style={{ gap: 18 }}>{events.filter((e) => e[0]).sort((a, b) => a[0]!.localeCompare(b[0]!)).map(([t, a, b, c]) => <div className="row" key={a} style={{ alignItems: 'flex-start' }}><small style={{ width: 38, paddingTop: 2 }}>{at(t!)}</small><i style={{ width: 9, height: 9, borderRadius: 9, background: c, marginTop: 5, flex: 'none' }} /><span><b>{a}</b><small>{b}</small></span></div>)}<div className="row" style={{ alignItems: 'flex-start' }}><small style={{ width: 38, paddingTop: 2 }}>Now</small><i style={{ width: 9, height: 9, borderRadius: 9, background: '#d97706', marginTop: 5, flex: 'none' }} /><span><b>Waiting for your approval</b><small>{from?.name} keeps the route until you decide</small></span></div></div>
        <div className="foot"><div className="note amber"><TriangleAlert /><span>If you reject, the route stays with {from?.name} and both can see your answer.</span></div></div></section>
    </div></div>
    {reject && <FormDialog title="Reject this handover?" text={`${from?.name} keeps Route ${f?.code}. You can start another handover later.`} ok="Reject handover" danger close={() => setReject(false)} save={async () => { await decide(false); toast('Handover rejected', undefined, 'warn') }} />}
  </>
}

'use client'
import { must } from '@cleenfleet/shared'
import type { Stop } from '@cleenfleet/types'
import { Bell, Check, Clock, Map as MapIcon, MapPin, Plus, Route as RouteIcon, TriangleAlert, Truck, UserX, Users, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { loadCrew, type Fleetbook } from '@/lib/crew'
import { db, useLive } from '@/lib/db'
import { useDesk } from '@/lib/desk'
import { day, km, pct, shift, WASTE, type Fleet } from '@/lib/types'
import { Btn, Dialog, done, Dot, Face, Kpi, Loading, Menu, Nothing, Opt, Person, Search, SwitchLine, Tag, toast, Top, useAct, wardItems, wasteItems } from '@/lib/ui'

type State = [string, 'green' | 'red' | 'amber' | 'blue', string]
const stateOf = (f: Fleet): State => f.status === 'active' ? ['On route', 'blue', 'road'] : f.driver && f.truck ? ['Assigned', 'green', 'ok'] : !f.driver && !f.truck ? ['Unassigned', 'red', 'none'] : [f.driver ? 'Truck missing' : 'Driver missing', 'amber', 'none']
export default function Assignments() {
  const { council, fleet, wards, canEdit, reload: refresh } = useDesk(), [q, setQ] = useState(''), [ward, setWard] = useState(''), [waste, setWaste] = useState(''), [state, setState] = useState(''), [edit, setEdit] = useState<{ id: string; choose?: boolean } | null>(null)
  const { data, error, reload } = useLive(`assign-${fleet.length}`, async () => { const [book, stops, homes] = await Promise.all([loadCrew(fleet), must<Stop[]>(db.from('route_stops').select('id,route_id,seq,name,lat,lng').order('seq').limit(2000)), must<{ route_id: string }[]>(db.from('residents').select('route_id'))]); return { book, stops, homes } }, ['routes'])
  useEffect(() => { const id = new URLSearchParams(location.search).get('route'); if (id) { setEdit({ id }); history.replaceState(null, '', '/assignments') } }, [])
  if (!data) return <Loading error={error} />
  const list = fleet.filter((f) => (!q || `${f.code} ${f.truck} ${f.driver} ${f.area}`.toLowerCase().includes(q.toLowerCase())) && (!ward || f.ward === ward) && (!waste || f.waste === waste) && (!state || stateOf(f)[2] === state))
  const open = fleet.filter((f) => stateOf(f)[2] === 'none'), drivers = data.book.drivers.filter((d) => d.active), spare = drivers.filter((d) => !d.on_leave && !d.route), cur = edit && fleet.find((f) => f.route_id === edit.id)
  return <>
    <Top over="Operations" title="Assignments" sub={`Today · ${day(new Date(), true)} · ${council.name}`}><Btn kind="plain" icon={MapPin} href="/routes">Routes & stops</Btn>{canEdit && fleet.length > 0 && <Btn icon={Plus} onClick={() => setEdit({ id: (open[0] ?? fleet[0]).route_id, choose: true })}>New assignment</Btn>}</Top>
    <div className="body">
      <div className="kpis"><Kpi label="Routes" value={fleet.length} note={`Across ${wards.length} wards`} icon={MapIcon} noteTone="accent" /><Kpi label="Assigned" value={fleet.length - open.length} note={`${pct(fleet.length - open.length, fleet.length)} ready`} icon={Check} tone="green" /><Kpi label="Unassigned" value={open.length} note={open.length ? 'Needs action' : 'Every route is covered'} icon={TriangleAlert} tone="red" noteTone={open.length ? 'red' : 'green'} /><Kpi label="Drivers available" value={spare.length} note={`${drivers.filter((d) => d.on_leave).length} on leave`} icon={Users} tone="blue" /></div>
      {open[0] && <div className="strip"><Dot icon={TriangleAlert} size="b" /><span className="grow"><b className="t-amber">{open.length === 1 ? `Route ${open[0].code} is not ready` : `${open.length} routes are not ready`}</b><small>{open.map((f) => `${f.code}: ${!f.driver && !f.truck ? 'no truck or driver' : f.driver ? 'no truck' : 'no driver'}`).join(' · ')}. Residents cannot follow a truck until this is set.</small></span>{canEdit && <Btn onClick={() => setEdit({ id: open[0].route_id })}>Assign {open[0].code}</Btn>}</div>}
      <section className="card"><div className="row wrap" style={{ gap: 10 }}><Search label="Search route, truck or driver" value={q} set={setQ} /><Menu left label="Ward" items={wardItems(wards)} value={ward} set={setWard} /><Menu left label="Waste type" items={wasteItems} value={waste} set={setWaste} /><Menu left label="Status" items={[['', 'Status: All'], ['ok', 'Assigned'], ['road', 'On route'], ['none', 'Not ready']].map(([id, name]) => ({ id, name }))} value={state} set={setState} /><span className="muted" style={{ marginLeft: 'auto' }}>Showing {list.length} of {fleet.length}</span></div>
        {list.length ? <div className="grid"><table><thead><tr>{['Route', 'Waste type', 'Truck', 'Driver', 'Shift today', 'Status', ''].map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{list.map((f) => { const [name, tone, id] = stateOf(f); return <tr key={f.route_id} className={id === 'none' ? tone : ''}><td><b>{f.code}</b><small>{f.ward} · {f.zone || f.area}</small></td><td className="muted">{f.waste ? WASTE[f.waste][1] : '—'}</td><td><b>{f.truck ?? '—'}</b><small>{f.plate ?? 'No truck'}</small></td><td><Person name={f.driver} sub={f.driver_code} photo={f.photo} /></td><td className="muted">{f.waste ? shift(f.start_time, f.end_time) : 'No collection'}</td><td><Tag tone={tone}>{name}</Tag></td><td>{canEdit && <Btn small kind={id === 'none' ? '' : 'plain'} aria-label={`${id === 'none' ? 'Assign' : 'Edit'} ${f.code}`} onClick={() => setEdit({ id: f.route_id })}>{id === 'none' ? 'Assign' : 'Edit'}</Btn>}</td></tr> })}</tbody></table></div> : <Nothing icon={MapIcon} title="No routes match" />}</section>
    </div>
    {cur && edit && <Assign key={cur.route_id} f={cur} choose={edit.choose} fleet={fleet} book={data.book} stops={data.stops.filter((s) => s.route_id === cur.route_id)} homes={data.homes.filter((h) => h.route_id === cur.route_id).length} go={(id) => setEdit({ id, choose: true })} close={() => setEdit(null)} after={async () => { await refresh(); await reload() }} />}
  </>
}
function Assign({ f, fleet, choose, book, stops, homes, go, close, after }: { f: Fleet; fleet: Fleet[]; choose?: boolean; book: Fleetbook; stops: Stop[]; homes: number; go: (id: string) => void; close: () => void; after: () => Promise<void> }) {
  const [busy, act] = useAct(), okT = (t: Fleetbook['trucks'][number]) => t.status !== 'repair' && (!t.route || t.route.route_id === f.route_id), okD = (d: Fleetbook['drivers'][number]) => !d.on_leave && (!d.route || d.route.route_id === f.route_id)
  const trucks = [...book.trucks].sort((a, b) => Number(okT(b)) - Number(okT(a))), drivers = book.drivers.filter((d) => d.active).sort((a, b) => Number(okD(b)) - Number(okD(a)))
  const [truck, setTruck] = useState(f.truck_id ?? trucks.find(okT)?.id ?? ''), [driver, setDriver] = useState(f.driver_id ?? drivers.find(okD)?.id ?? ''), [tell, setTell] = useState(true), who = book.drivers.find((d) => d.id === driver), road = f.status === 'active'
  const save = () => act('save', async () => { await done(db.rpc('assign_route', { p_route: f.route_id, p_truck: truck || null, p_driver: driver || null, p_tell: tell && Boolean(driver) })); await after(); close(); toast(`Route ${f.code} saved`, who ? `${who.name}${tell ? ' was told in the app' : ' has the route'}` : 'No driver on this route') })
  return (
    <Dialog kind="drawer" close={close}>
      <header><div className="grow"><h3>{choose ? 'New assignment' : `Assign route ${f.code}`}</h3><p className="muted">{[f.ward, f.zone || f.area, f.waste && WASTE[f.waste][1]].filter(Boolean).join(' · ')}</p></div><button className="icon" aria-label="Close" onClick={close}><X /></button></header>
      <section>
        {choose && <Menu label="Route" wide={{ icon: RouteIcon, sub: `${f.ward} · ${f.area}` }} items={fleet.map((x) => ({ id: x.route_id, name: `Route ${x.code}${stateOf(x)[2] === 'none' ? ` · ${stateOf(x)[0]}` : ''}` }))} value={f.route_id} set={go} />}
        <div className="trio"><div><span><Clock />Shift</span><b>{f.waste ? shift(f.start_time, f.end_time) : 'None today'}</b></div><div><span><MapPin />Stops</span><b>{stops.length} stops · {homes} home{homes === 1 ? '' : 's'}</b></div><div><span><Truck />Distance</span><b>{km(stops).toFixed(1)} km</b></div></div>
        {road && <div className="note amber"><TriangleAlert /><span>This route is on the road. To change the driver now, start a handover from Live alerts.</span></div>}
        <b>Truck</b><div className="stack" style={{ gap: 10 }} role="radiogroup" aria-label="Truck">{trucks.map((t) => <Opt key={t.id} on={truck === t.id} pick={() => setTruck(t.id)} disabled={road || !okT(t)} icon={Truck} title={`${t.code} · ${t.model}`} text={t.plate} tag={t.status === 'repair' ? ['Maintenance', 'red'] : t.route && t.route.route_id !== f.route_id ? [`On ${t.route.code}`, 'amber'] : t.route ? ['On this route', 'blue'] : ['Available', 'green']} />)}</div>
        <b style={{ marginTop: 6 }}>Driver</b><div className="stack" style={{ gap: 10 }} role="radiogroup" aria-label="Driver">{drivers.map((d) => <Opt key={d.id} on={driver === d.id} pick={() => setDriver(d.id)} disabled={road || !okD(d)} face={<Face name={d.name} photo={d.photo} />} title={`${d.name} · ${d.code}`} text={d.licence} tag={d.on_leave ? ['On leave', 'grey'] : d.route && d.route.route_id !== f.route_id ? [`On ${d.route.code}`, 'amber'] : d.route ? ['On this route', 'blue'] : ['Available', 'green']} />)}{(f.driver_id || !driver) && <Opt on={!driver} pick={() => setDriver('')} disabled={road} icon={UserX} title="No driver for now" />}</div>
        <SwitchLine icon={Bell} title="Tell the driver in the app" text={who ? `${who.name.split(' ')[0]} gets the route and its stops now.` : 'Choose a driver first.'} on={tell && Boolean(who)} disabled={!who || road} set={setTell} />
      </section>
      <footer><Btn kind="plain" onClick={close}>Cancel</Btn><Btn icon={Check} disabled={road || (truck === (f.truck_id ?? '') && driver === (f.driver_id ?? ''))} busy={busy === 'save'} onClick={save}>{tell && who ? 'Assign & tell driver' : 'Save'}</Btn></footer>
    </Dialog>
  )
}

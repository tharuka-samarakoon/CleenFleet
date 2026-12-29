'use client'
import { must } from '@cleenfleet/shared'
import type { PickupLog, Stop } from '@cleenfleet/types'
import { ArrowRight, MapPin, Truck } from 'lucide-react'
import { Fragment, useEffect, useState } from 'react'
import { db, useLive } from '@/lib/db'
import { useDesk } from '@/lib/desk'
import { Map, truckPins } from '@/lib/Map'
import { at, REASON, routeState, shift, WASTE } from '@/lib/types'
import { Btn, Dot, Menu, Nothing, Steps, Tag, Top, wardItems, wasteItems } from '@/lib/ui'

const WORD = { collected: 'Collected', skipped: 'No bins out', blocked: 'Road blocked' }
export default function Monitoring() {
  const { council, fleet, wards } = useDesk(), [ward, setWard] = useState(''), [waste, setWaste] = useState(''), [pick, setPick] = useState('')
  useEffect(() => { setPick(new URLSearchParams(location.search).get('route') ?? '') }, [])
  const list = fleet.filter((f) => (!ward || f.ward === ward) && (!waste || f.waste === waste)), cur = list.find((f) => f.route_id === pick) ?? list.find((f) => f.status === 'active') ?? list[0]
  const { data } = useLive(`stops-${cur?.route_id}-${cur?.trip_id}`, async () => {
    if (!cur) return { id: '', stops: [], logs: [] }
    const [stops, logs] = await Promise.all([must<Stop[]>(db.from('route_stops').select('id,route_id,seq,name,lat,lng').eq('route_id', cur.route_id).order('seq')), cur.trip_id ? must<PickupLog[]>(db.from('pickup_logs').select('*').eq('trip_id', cur.trip_id)) : []])
    return { id: cur.route_id, stops, logs }
  }, ['pickup_logs'])
  const mine = data?.id === cur?.route_id ? data : null, log = (id: string) => mine?.logs.find((l) => l.stop_id === id), next = cur?.status === 'active' ? mine?.stops.find((s) => !log(s.id)) : undefined, live = list.filter((f) => f.status === 'active' && !f.stale).length
  return <>
    <Top over="Operations" title="Fleet monitoring" sub={`${council.name} · ${ward || 'All wards'} · Live`}><Menu label="Ward" icon={MapPin} items={wardItems(wards)} value={ward} set={setWard} /><Menu label="Waste type" items={wasteItems} value={waste} set={setWaste} /><Btn kind="plain" icon={Truck} href="/trucks">View truck records</Btn></Top>
    <div className="body"><div className="cols">
      <section className="card tall"><div className="row between wrap"><span className="row"><h2>{ward || 'All wards'}</h2><Tag tone={live ? 'green' : 'grey'}>{live ? `GPS live · ${at(new Date().toISOString())}` : 'No live truck'}</Tag></span><span className="row"><span className="key"><i className="o" style={{ background: '#14532d' }} />On time</span><span className="key"><i className="o" style={{ background: '#dc2626' }} />Delayed or no signal</span>{cur && <span className="key"><i className="o" style={{ background: '#16a34a' }} />Route {cur.code}</span>}</span></div>
        <Map size="tall-map" fit={`${cur?.route_id}${Boolean(mine)}`} lines={mine ? [mine.stops.map((s) => [s.lat, s.lng])] : []} pins={[...(mine?.stops ?? []).map((s) => ({ id: s.id, lat: s.lat, lng: s.lng, kind: log(s.id)?.status === 'collected' ? 'done' as const : 'stop' as const, label: s.name })), ...truckPins(list).map((p) => ({ ...p, go: () => setPick(p.id) }))]} />
        {cur && mine && <div className="note quiet wrap" style={{ alignItems: 'center' }}><b className="t-accent">Route {cur.code}</b>{mine.stops.filter((_, i, a) => a.length <= 5 || i % 2 === 0).map((s, i) => <Fragment key={s.id}>{i > 0 && <ArrowRight style={{ width: 14, margin: 0, color: 'var(--muted)' }} />}<span className={log(s.id) ? 't-green' : s === next ? '' : 'muted'} style={{ fontWeight: 550 }}>{s.name}</span></Fragment>)}</div>}</section>
      <section className="card tall"><div><h2>Trucks{ward && ` in ${ward}`}</h2><small>{list.filter((f) => f.truck).length} trucks · updates every 15 s</small></div>
        {list.map((f) => { const [name, tone] = routeState(f); return <button key={f.route_id} className={`truckrow ${tone === 'red' ? 'bad' : ''}`} aria-pressed={f === cur} onClick={() => setPick(f.route_id)}><Dot icon={Truck} size="b" tone={tone === 'red' ? 'red' : undefined} /><span className="grow"><b>{f.truck ?? `Route ${f.code}`}</b><small>{f.delay_until ? REASON[f.delay_reason ?? 'other'] : f.status === 'active' ? `${f.collected + f.missed} of ${f.total} stops` : f.driver ? shift(f.start_time, f.end_time) : 'No driver'}{f.waste ? ` · ${WASTE[f.waste][1]}` : ''}</small></span><Tag tone={tone}>{name}</Tag></button> })}
        {!list.length && <Nothing icon={Truck} title="No trucks match" />}
        {cur && mine && <><b style={{ marginTop: 4 }}>Route {cur.code} · stops</b><Steps items={mine.stops.map((s) => { const l = log(s.id); return { title: s.name, text: l ? `${WORD[l.status]} · ${at(l.logged_at)}` : s === next ? 'Next stop' : 'Waiting', state: l ? (l.status === 'collected' ? 'done' : 'bad') : s === next ? 'now' : undefined } })} /></>}
        <div className="foot"><Btn className="fill" icon={Truck} href="/trucks">View truck records</Btn></div></section>
    </div></div>
  </>
}

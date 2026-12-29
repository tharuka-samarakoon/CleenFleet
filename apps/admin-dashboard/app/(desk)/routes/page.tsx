'use client'
import { must } from '@cleenfleet/shared'
import type { Route, Stop } from '@cleenfleet/types'
import { ArrowDown, ArrowUp, MapPin, Plus, Save, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { db, useLive } from '@/lib/db'
import { useDesk } from '@/lib/desk'
import { Map } from '@/lib/Map'
import { Btn, done, Field, Loading, Nothing, Seg, Tag, toast, Top, useAct } from '@/lib/ui'

type Edit = Omit<Route, 'council_id'> & { stops: Omit<Stop, 'route_id' | 'seq'>[]; fresh?: boolean }
export default function Routes() {
  const { council, fleet, canEdit, reload: refresh } = useDesk(), [busy, act] = useAct(), [id, setId] = useState<string | null>(null), [e, setE] = useState<Edit | null>(null)
  const { data, error, reload } = useLive('routes', async () => {
    const [routes, stops] = await Promise.all([must<Route[]>(db.from('routes').select('*').eq('council_id', council.id).order('code')), must<Stop[]>(db.from('route_stops').select('id,route_id,seq,name,lat,lng').order('seq').limit(2000))])
    return { routes, stops }
  })
  const open = (r: Route, all: Stop[]) => { setId(r.id); setE({ id: r.id, code: r.code, area: r.area, ward: r.ward, zone: r.zone, driver_id: r.driver_id, truck_id: r.truck_id, stops: all.filter((s) => s.route_id === r.id).map(({ id, name, lat, lng }) => ({ id, name, lat, lng })) }) }
  useEffect(() => { if (data?.routes[0] && !id) open(data.routes[0], data.stops) }, [data, id])
  if (!data) return <Loading error={error} />
  const set = (p: Partial<Edit>) => setE((x) => x && { ...x, ...p }), locked = fleet.find((f) => f.route_id === id)?.status === 'active'
  const setStop = (i: number, p: Partial<Stop>) => e && set({ stops: e.stops.map((s, k) => (k === i ? { ...s, ...p } : s)) })
  const move = (i: number, by: number) => { if (!e) return; const s = [...e.stops]; [s[i], s[i + by]] = [s[i + by], s[i]]; set({ stops: s }) }
  const add = () => { setId('new'); setE({ id: crypto.randomUUID(), code: '', area: '', ward: '', zone: '', driver_id: null, truck_id: null, stops: [], fresh: true }) }
  const save = () => act('save', async () => {
    if (!e) return
    const gone = data.stops.filter((s) => s.route_id === e.id && !e.stops.some((x) => x.id === s.id)).map((s) => s.id)
    if (gone.length && !confirm(`Remove ${gone.length} stop${gone.length > 1 ? 's' : ''}? Homes there must choose their street again, and past pickups at ${gone.length > 1 ? 'these stops' : 'this stop'} are deleted.`)) return
    const row = { code: e.code.trim().toUpperCase(), area: e.area.trim(), ward: e.ward.trim(), zone: e.zone.trim() }
    await done(e.fresh ? db.from('routes').insert({ id: e.id, council_id: council.id, ...row }) : db.from('routes').update(row).eq('id', e.id))
    if (e.fresh) { setE({ ...e, fresh: false }); setId(e.id) }
    if (gone.length) await done(db.from('route_stops').delete().in('id', gone))
    if (e.stops.length) await done(db.from('route_stops').upsert(e.stops.map((s, i) => ({ id: s.id, route_id: e.id, seq: i + 1, name: s.name.trim() || `Stop ${i + 1}`, lat: s.lat, lng: s.lng }))))
    await reload(); refresh(); toast('Route saved', row.code)
  })
  const text = (k: 'code' | 'area' | 'ward' | 'zone', label: string, eg: string, max: number) => e && <Field label={label} value={e[k]} placeholder={eg} maxLength={max} disabled={!canEdit} onChange={(x) => set({ [k]: x.target.value })} />
  return <>
    <Top over="Assignments" title="Routes & stops" sub="Streets each truck visits, in order" back="/assignments">{canEdit && <Btn icon={Plus} onClick={add}>New route</Btn>}</Top>
    <div className="body">
      <Seg tabs label="Route" value={id ?? ''} set={(v) => { const x = data.routes.find((y) => y.id === v); if (x) open(x, data.stops) }} items={[...data.routes.map((r): [string, string] => [r.id, r.code]), ...(e?.fresh ? [['new', 'New'] as [string, string]] : [])]} />
      {!e ? <Nothing icon={MapPin} title="Add your first route" /> : <div className="cols c420">
        <section className="card"><div className="row between"><div><h2>{canEdit ? 'Click the map to add a stop' : 'Stops'}</h2>{canEdit && <small>Drag a stop to move it</small>}</div>{locked && <Tag tone="blue">On the road now</Tag>}</div>
          <Map size="tall-map" fit={e.id} lines={[e.stops.map((s) => [s.lat, s.lng])]} pins={e.stops.map((s, i) => ({ id: s.id, lat: s.lat, lng: s.lng, kind: 'stop', text: String(i + 1), label: s.name }))} {...(canEdit ? { onPick: (lat: number, lng: number) => set({ stops: [...e.stops, { id: crypto.randomUUID(), name: '', lat, lng }] }), onMove: (sid: string, lat: number, lng: number) => set({ stops: e.stops.map((s) => (s.id === sid ? { ...s, lat, lng } : s)) }) } : {})} />
        </section>
        <section className="card"><h2>{e.fresh ? 'New route' : `Route ${e.code}`}</h2>
          <div className="two">{text('code', 'Route code', 'C-07', 12)}{text('ward', 'Ward', 'Ward 34', 40)}{text('area', 'Area', 'Colombo 07', 60)}{text('zone', 'Neighbourhood', 'Cinnamon Gardens', 60)}</div>
          <span className="cap">Stops in order</span>
          <div className="stack stops" style={{ gap: 8 }}>{e.stops.map((s, i) => <div className="row" key={s.id}><span className="n">{i + 1}</span><input aria-label={`Stop ${i + 1} street`} placeholder="Street" value={s.name} maxLength={60} disabled={!canEdit} onChange={(x) => setStop(i, { name: x.target.value })} />{canEdit && <><button className="icon s" aria-label={`Move ${s.name} up`} disabled={!i} onClick={() => move(i, -1)}><ArrowUp /></button><button className="icon s" aria-label={`Move ${s.name} down`} disabled={i === e.stops.length - 1} onClick={() => move(i, 1)}><ArrowDown /></button><button className="icon s" aria-label={`Remove ${s.name}`} onClick={() => set({ stops: e.stops.filter((x) => x.id !== s.id) })}><Trash2 /></button></>}</div>)}{!e.stops.length && <p className="muted">No stops yet.</p>}</div>
          {canEdit && <div className="foot">{!e.fresh && <Btn kind="plain" href={`/assignments?route=${e.id}`}>Truck & driver</Btn>}<Btn className="fill" icon={Save} busy={busy === 'save'} disabled={!e.code.trim() || !e.area.trim() || !e.ward.trim()} onClick={save}>Save route</Btn></div>}
        </section>
      </div>}
    </div>
  </>
}

'use client'
import { must } from '@cleenfleet/shared'
import type { Slot, Waste } from '@cleenfleet/types'
import { Bell, CalendarDays, Check, Clock, LayoutDashboard, MapPin, Send, Trash2, TriangleAlert, Truck, User } from 'lucide-react'
import { useEffect, useState } from 'react'
import { db, useLive } from '@/lib/db'
import { useDesk } from '@/lib/desk'
import { at as clock, DAYS, hm, shift, WASTE } from '@/lib/types'
import { Btn, done, Dot, Loading, Menu, Nothing, SwitchLine, Tag, toast, Top, useAct, wardItems } from '@/lib/ui'

type Draft = { waste: Waste | null; start: string; end: string }
interface Sent { time: string; tell: boolean; homes: number; rows: { key: string; code: string; area: string; dow: number; d: Draft; crew: string }[] }
const ORDER = [1, 2, 3, 4, 5, 6, 0]
/** Changes stay as a draft until they are published, so residents get one alert and not ten. */
export default function Schedules() {
  const { me, council, fleet, wards, canEdit, reload: refresh } = useDesk(), [busy, act] = useAct(), [draft, setDraft] = useState<Record<string, Draft>>({}), [pick, setPick] = useState(''), [ward, setWard] = useState(''), [tell, setTell] = useState(true), [sent, setSent] = useState<Sent | null>(null)
  const { data, error, reload } = useLive('schedules', async () => { const [slots, homes] = await Promise.all([must<Slot[]>(db.from('schedules').select('*').limit(2000)), must<{ route_id: string }[]>(db.from('residents').select('route_id'))]); return { slots, homes } })
  const n = Object.keys(draft).length
  useEffect(() => { if (!n) return; const stay = (e: BeforeUnloadEvent) => e.preventDefault(); addEventListener('beforeunload', stay); return () => removeEventListener('beforeunload', stay) }, [n])
  if (!data) return <Loading error={error} />
  const list = fleet.filter((f) => !ward || f.ward === ward), first = list[0] && `${list[0].route_id}|${(data.slots.find((s) => s.route_id === list[0].route_id) ?? { dow: 1 }).dow}`, at = list.some((f) => pick.startsWith(f.route_id)) ? pick : first
  const saved = (k: string): Draft => { const [r, dow] = k.split('|'), s = data.slots.find((x) => x.route_id === r && x.dow === Number(dow)), mate = data.slots.find((x) => x.route_id === r); return { waste: s?.waste ?? null, start: hm((s ?? mate)?.start_time) || '07:00', end: hm((s ?? mate)?.end_time) || '10:00' } }
  const now = (k: string) => draft[k] ?? saved(k), wrong = (d: Draft) => Boolean(d.waste) && !(d.start && d.end > d.start), bad = Object.values(draft).some(wrong)
  const change = (k: string, p: Partial<Draft>) => { const next = { ...now(k), ...p }, was = saved(k), same = next.waste === was.waste && (!next.waste || (next.start === was.start && next.end === was.end)); setDraft((d) => { const { [k]: _, ...rest } = d; return same ? rest : { ...rest, [k]: next } }) }
  const usual = (r: string) => { const s = data.slots.find((x) => x.route_id === r); return s ? shift(s.start_time, s.end_time) : 'No times yet' }
  const homesOf = (ids: string[]) => data.homes.filter((h) => ids.includes(h.route_id)).length, touched = [...new Set(Object.keys(draft).map((k) => k.split('|')[0]))]
  const publish = () => act('go', async () => {
    const rows = Object.entries(draft).map(([key, d]) => { const [id, dow] = key.split('|'), f = fleet.find((x) => x.route_id === id)!; return { key, id, code: f.code, area: f.area, ward: f.ward, dow: Number(dow), d, crew: f.truck || f.driver ? `${f.truck ?? 'No truck'} · ${f.driver ?? 'No driver'}` : 'Not assigned' } })
    await done(db.rpc('publish_slots', { p_slots: rows.map((r) => ({ route_id: r.id, dow: r.dow, waste: r.d.waste, start_time: r.d.start, end_time: r.d.end })), p_tell: tell }))
    await reload(); refresh(); setSent({ time: new Date().toISOString(), tell, homes: homesOf(touched), rows }); setDraft({}); toast('Schedule published', tell ? 'Residents were told in the app' : undefined)
  })

  if (sent) return <>
    <Top over="Planning" title="Schedule published" sub={council.name}><Tag tone="green">Live for residents</Tag></Top>
    <div className="body"><div className="cols c420">
      <section className="card tall"><div className="row" style={{ gap: 16 }}><Dot icon={Check} size="big" tone="green" /><div><h3 style={{ fontSize: 24 }}>Schedule updated</h3><p className="muted">Published at {clock(sent.time)} by {me.full_name}. Residents can see the new days now.</p></div></div>
        <div className="table-kv">{sent.rows.map((r) => <div key={r.key}><span>Route {r.code} · {DAYS[r.dow]}</span><b>{r.d.waste ? `${WASTE[r.d.waste][1]} · ${r.d.start} – ${r.d.end}` : 'No collection'}</b><small>{r.crew}</small></div>)}<div><span>Residents told</span><b>{sent.tell ? `${sent.homes} home${sent.homes === 1 ? '' : 's'} · in the app` : 'Not sent'}</b><Tag tone={sent.tell ? 'green' : 'grey'}>{sent.tell ? 'Sent' : 'Off'}</Tag></div></div>
        <div className="foot"><Btn icon={CalendarDays} onClick={() => setSent(null)}>Back to schedules</Btn><Btn kind="plain" icon={LayoutDashboard} href="/">Go to fleet overview</Btn></div></section>
      <section className="card tall"><div><h2>What residents see</h2><small>Resident app</small></div><img className="pic" src="/ob-bins.webp" alt="" />
        {sent.tell && <div className="card" style={{ flexDirection: 'row', padding: 14, boxShadow: '0 4px 14px #0f172a14' }}><span className="logo" style={{ width: 36, height: 36, borderRadius: 9 }}><img src="/logo.png" alt="" style={{ width: 32 }} /></span><span className="grow"><span className="row between"><b style={{ fontSize: 13 }}>CleenFleet</b><small>now</small></span><b>Pickup days changed</b><small>Open the calendar to see the new days.</small></span></div>}</section>
    </div></div>
  </>

  const cur = at ? now(at) : null, f = fleet.find((r) => r.route_id === at?.split('|')[0]), dow = Number(at?.split('|')[1]), was = at ? saved(at) : null
  return <>
    <Top over="Planning" title="Collection schedules" sub={`${ward || 'All wards'} · repeats every week`}>{n > 0 && <Tag tone="amber">Draft · {n} not published</Tag>}<Menu label="Ward" icon={MapPin} items={wardItems(wards)} value={ward} set={setWard} />{canEdit && <Btn icon={Send} disabled={!n || bad} busy={busy === 'go'} onClick={publish}>Publish schedule</Btn>}</Top>
    <div className="body"><div className="cols">
      <section className="card tall"><div className="row between wrap"><div><h2>Weekly schedule{ward && ` · ${ward}`}</h2><small>Pick a day to change its waste type or time</small></div><span className="row">{(['wet', 'recycle', 'general'] as const).map((w, i) => <span className="key" key={w}><i style={{ background: ['var(--accent)', 'var(--blue)', 'var(--grey)'][i] }} />{WASTE[w][1]}</span>)}</span></div>
        {list.length ? <div className="grid week"><table><thead><tr><th>Area · route</th>{ORDER.map((d) => <th key={d}>{DAYS[d].slice(0, 3)}</th>)}</tr></thead><tbody>{list.map((r) => <tr key={r.route_id}><td><b>{r.zone || r.area}</b><small>Route {r.code} · {usual(r.route_id)}</small></td>{ORDER.map((d) => { const k = `${r.route_id}|${d}`, s = now(k); return <td key={d}><button className={`slot ${s.waste ?? 'no'} ${draft[k] ? 'new' : ''}`} aria-pressed={at === k} aria-label={`${r.code} ${DAYS[d]}: ${s.waste ? WASTE[s.waste][1] : 'no collection'}`} onClick={() => setPick(k)}>{s.waste ? WASTE[s.waste][0] : '—'}</button></td> })}</tr>)}</tbody></table></div> : <Nothing icon={CalendarDays} title="No routes in this ward" />}
        <div className="note quiet"><TriangleAlert /><span>The week repeats. For one holiday, send residents a message from Live alerts instead.</span></div></section>
      <section className="card tall">{!cur || !at || !f || !was ? <Nothing icon={CalendarDays} title="Choose a day" /> : <>
        <div><span className="t-accent" style={{ fontWeight: 600, fontSize: 13 }}>Edit collection day</span><h3 style={{ margin: '2px 0' }}>{f.zone || f.area} · Route {f.code}</h3><small>Every {DAYS[dow]}</small></div>
        <div className="field">Waste type<Menu label="Waste type" wide={{ icon: Trash2, sub: cur.waste !== was.waste ? `Changed from ${was.waste ? WASTE[was.waste][1] : 'no collection'}` : undefined }} items={[...(['wet', 'recycle', 'general'] as const).map((w) => ({ id: w as string, name: WASTE[w][1] })), { id: '', name: 'No collection' }]} value={cur.waste ?? ''} set={(w) => canEdit && change(at, { waste: (w || null) as Waste | null })} /></div>
        {cur.waste && <div className="field">Time window<div className="two">{(['start', 'end'] as const).map((k) => <span className="box" key={k}><Clock /><input type="time" aria-label={k === 'start' ? 'From' : 'To'} value={cur[k]} disabled={!canEdit} onChange={(e) => change(at, { [k]: e.target.value })} /></span>)}</div></div>}
        {wrong(cur) && <p className="error" role="alert">The end must be after the start.</p>}
        <div className="field">Truck & driver<a className="line" href={`/assignments?route=${f.route_id}`}><Dot icon={Truck} /><span className="grow"><b>{f.truck ?? 'No truck'} · {f.driver ?? 'No driver'}</b><small>Change in Assignments</small></span></a></div>
        <SwitchLine icon={Bell} title="Tell residents" text={`App alert to homes on the changed routes: ${homesOf(touched.length ? touched : [f.route_id])}`} on={tell} disabled={!canEdit} set={setTell} />
        {n > 0 && <div className="note green"><User /><span>Residents see this only after you publish.</span></div>}
        {canEdit && <div className="foot"><Btn kind="plain" disabled={!n} onClick={() => setDraft({})}>Undo all</Btn><Btn className="fill" icon={Send} disabled={!n || bad} busy={busy === 'go'} onClick={publish}>Publish schedule</Btn></div>}</>}</section>
    </div></div>
  </>
}

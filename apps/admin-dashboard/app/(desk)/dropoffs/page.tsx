'use client'
import { must } from '@cleenfleet/shared'
import type { Trip } from '@cleenfleet/types'
import { Camera, Check, CircleCheck, Printer, Scale, ShieldCheck, TriangleAlert, Truck } from 'lucide-react'
import { useState } from 'react'
import { loadCrew } from '@/lib/crew'
import { db, useLive } from '@/lib/db'
import { useDesk } from '@/lib/desk'
import { at, day, today } from '@/lib/types'
import { Btn, done, Dot, Kpi, Loading, Nothing, Photo, Tag, toast, Top, useAct } from '@/lib/ui'

const back = (d: string, n: number) => new Date(new Date(`${d}T12:00Z`).getTime() - n * 864e5).toISOString().slice(0, 10), t1 = (n: number) => `${n.toFixed(1)} t`
const stateOf = (t: Trip): [string, 'green' | 'red' | 'amber' | 'blue' | 'grey'] => t.status === 'active' ? ['On route', 'grey'] : t.dropoff_status === 'checked' ? ['Verified', 'green'] : t.dropoff_status === 'mismatch' ? ['Mismatch', 'red'] : t.dropoff_status === 'waiting' ? ['To check', 'blue'] : ['No ticket', 'amber']
export default function Dropoffs() {
  const { council, fleet, canEdit } = useDesk(), [busy, act] = useAct(), [date, setDate] = useState(today), [pick, setPick] = useState('')
  const { data, error, reload } = useLive(`drops-${date}-${fleet.length}`, async () => { const [trips, book] = await Promise.all([must<Trip[]>(db.from('trips').select('*').gte('trip_date', back(date, 30)).lte('trip_date', date).order('started_at', { ascending: false }).limit(1000)), loadCrew(fleet)]); return { trips, book } }, ['trips'])
  if (!data) return <Loading error={error} />
  const list = data.trips.filter((t) => t.trip_date === date), yest = data.trips.filter((t) => t.trip_date === back(date, 1)), sum = (l: Trip[]) => l.reduce((n, t) => n + Number(t.weight_t ?? 0), 0), ended = list.filter((t) => t.status === 'completed'), ok = ended.filter((t) => t.dropoff_status === 'checked'), bad = ended.filter((t) => t.dropoff_status === 'mismatch'), wait = ended.length - ok.length - bad.length, given = ended.filter((t) => t.weight_t != null), more = sum(list) - sum(yest)
  const truck = (t: Trip) => data.book.trucks.find((x) => x.id === t.truck_id)?.code ?? '—', driver = (t: Trip) => data.book.drivers.find((x) => x.id === t.driver_id), code = (t: Trip) => fleet.find((f) => f.route_id === t.route_id)?.code ?? '—'
  const usual = (t: Trip) => { const old = data.trips.filter((x) => x.route_id === t.route_id && x.trip_date < t.trip_date && x.waste === t.waste && x.weight_t != null); return old.length ? sum(old) / old.length : null }
  const t = list.find((x) => x.id === pick) ?? list.find((x) => x.dropoff_status === 'waiting') ?? list[0], est = t && usual(t), save = (yes: boolean) => act(yes ? 'ok' : 'no', async () => { await done(db.rpc('check_dropoff', { p_trip: t.id, p_ok: yes })); await reload(); toast(yes ? 'Shift closed' : 'Marked as a mismatch', `${truck(t)} · ${t.ticket || 'no ticket'}`, yes ? undefined : 'warn') })
  return <>
    <Top over="Records" title="Drop-offs & weighbridge" sub={`End-of-shift drop-offs${council.station ? ` · ${council.station}` : ''} · ${day(date, true)}`}><label className="find" style={{ minHeight: 44 }}><input type="date" aria-label="Day" value={date} max={today()} style={{ width: 128 }} onChange={(e) => e.target.value && setDate(e.target.value)} /></label><Btn icon={Printer} onClick={() => print()}>Export PDF</Btn></Top>
    <div className="body">
      <div className="kpis"><Kpi label="Delivered" value={t1(sum(list))} note={`${t1(Math.abs(more))} ${more < 0 ? 'less' : 'more'} than the day before`} icon={Truck} noteTone="accent" /><Kpi label="Drop-offs verified" value={`${ok.length} / ${ended.length}`} note={wait ? `${wait} waiting` : 'All checked'} icon={CircleCheck} tone="green" noteTone={wait ? 'amber' : 'green'} /><Kpi label="Average load" value={given.length ? t1(sum(given) / given.length) : '–'} note="Per truck" icon={Scale} tone="grey" noteTone="grey" /><Kpi label="Weight mismatch" value={bad.length} note={bad.map(truck).join(', ') || 'None'} icon={TriangleAlert} tone="red" noteTone={bad.length ? 'red' : 'green'} /></div>
      <div className="cols c400">
        <section className="card under"><div><h2>Drop-off log</h2><small>Net weight and ticket from each driver’s end-of-shift screen</small></div>
          {list.length ? <div className="grid"><table><thead><tr>{['Truck · driver', 'Route', 'Net weight', 'Ticket', 'Sent', 'Status'].map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{list.map((x) => { const [n, tone] = stateOf(x); return <tr key={x.id} className={`pick ${tone === 'red' ? 'red' : x === t ? 'on' : ''}`} onClick={() => setPick(x.id)}><td><button className="row" onClick={() => setPick(x.id)} aria-label={`Show ${truck(x)}`}><Dot icon={Truck} /><span><b>{truck(x)}</b><small>{driver(x)?.name}</small></span></button></td><td className="muted">{code(x)}</td><td><b>{x.weight_t != null ? t1(Number(x.weight_t)) : '—'}</b></td><td className="muted">{x.ticket || (x.status === 'completed' ? <b className="t-amber">Missing</b> : '—')}</td><td className="muted">{x.dropped_at ? at(x.dropped_at) : '—'}</td><td><Tag tone={tone}>{n}</Tag></td></tr> })}</tbody></table></div> : <Nothing icon={Truck} title="No trips on this day" />}
          <div className="foot"><div className="note green grow"><ShieldCheck /><span>Drivers enter the net weight and ticket number at the depot. Compare them with the weighbridge before you close the shift.</span></div></div></section>
        {t && <section className="card under"><div className="row between"><div><h2>Weighbridge receipt</h2><small>{[t.ticket, truck(t)].filter(Boolean).join(' · ')}</small></div><Tag tone={stateOf(t)[1]}>{stateOf(t)[0]}</Tag></div>
          {t.receipt_path ? <Photo path={t.receipt_path} alt="Receipt photo from the driver" fallback="/truck-photo.webp" /> : <div className="empty" style={{ background: 'var(--quiet)', borderRadius: 12, border: '1px solid var(--line)', padding: 26 }}><Dot icon={Camera} size="b" />No receipt photo</div>}
          <div className="lines kv"><div><span className="muted">Driver</span><b>{driver(t)?.name} · {driver(t)?.code}</b></div>{council.station && <div><span className="muted">Station</span><b>{council.station}</b></div>}<div><span className="muted">Net weight</span><b>{t.weight_t != null ? t1(Number(t.weight_t)) : '—'}</b></div><div><span className="muted">Usual on this route</span><b>{est ? t1(est) : 'Not known yet'}</b></div><div><span className="muted">Shift</span><b>{at(t.started_at)}{t.ended_at ? ` – ${at(t.ended_at)}` : ' – now'}</b></div></div>
          {canEdit && t.dropoff_status !== 'none' && <div className="foot"><Btn className="fill" icon={Check} disabled={t.dropoff_status === 'checked'} busy={busy === 'ok'} onClick={() => save(true)}>{t.dropoff_status === 'checked' ? 'Shift closed' : 'Close shift'}</Btn><Btn kind="plain" icon={TriangleAlert} disabled={t.dropoff_status === 'mismatch'} busy={busy === 'no'} onClick={() => save(false)}>Flag mismatch</Btn></div>}</section>}
      </div>
    </div>
  </>
}

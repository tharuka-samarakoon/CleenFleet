'use client'
import { must } from '@cleenfleet/shared'
import { CalendarDays, ChartColumn, CircleCheck, Clock, Download, MapPin, MessageCircle, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { db, useLive } from '@/lib/db'
import { useDesk } from '@/lib/desk'
import { Map } from '@/lib/Map'
import { due, pct, reportState, saveCsv, typeOf, when, type Report, type Stats } from '@/lib/types'
import { Btn, Kpi, Loading, Menu, Nothing, Seg, Tag, Top, wardItems } from '@/lib/ui'

type Tab = 'open' | 'assigned' | 'done'
/** Reports closest to their deadline are on top. */
export default function Complaints() {
  const { council, reports, wards, wardOf } = useDesk(), [days, setDays] = useState<'7' | '30'>('7'), [ward, setWard] = useState(''), [tab, setTab] = useState<Tab>('open')
  const { data, error } = useLive(`complaints-${days}-${ward}`, async () => { const [s, past] = await Promise.all([must<Stats>(db.rpc('council_stats', { p_days: Number(days), p_ward: ward || null })), must<Report[]>(db.from('complaints').select('*').in('status', ['resolved', 'closed']).gte('created_at', new Date(Date.now() - Number(days) * 864e5).toISOString()).order('resolved_at', { ascending: false }).limit(200))]); return { s, past } }, ['complaints'])
  if (!data) return <Loading error={error} />
  const mine = (r: Report) => !ward || wardOf(r.route_id) === ward, live = reports.filter(mine), past = data.past.filter(mine), all = { open: live.filter((r) => r.status === 'open'), assigned: live.filter((r) => r.status === 'assigned'), done: past }, list = all[tab], s = data.s
  const hot = council.rules.hotspot === false ? [] : s.hotspots.filter((h) => h.n >= 3), fresh = live.filter((r) => new Date(r.created_at).toDateString() === new Date().toDateString()).length, period = `Last ${days} days`
  return <>
    <Top over="Residents" title="Complaints & hotspots" sub={`Resident reports · ${ward || 'All wards'} · ${period}`}><Menu label="Period" icon={CalendarDays} items={[{ id: '7', name: 'Last 7 days' }, { id: '30', name: 'Last 30 days' }]} value={days} set={setDays} /><Menu label="Ward" icon={MapPin} items={wardItems(wards)} value={ward} set={setWard} /><Btn kind="plain" icon={Download} onClick={() => saveCsv('reports', [['Report', 'Type', 'Address', 'Ward', 'Reported', 'Due', 'Status', 'Resolved'], ...[...live, ...past].map((r) => [r.code, typeOf(r), r.address, wardOf(r.route_id), r.created_at, r.due_at, reportState(r)[0], r.resolved_at])])}>Export</Btn></Top>
    <div className="body">
      <div className="kpis"><Kpi label="Open reports" value={live.length} note={`${fresh} new today`} icon={MessageCircle} tone="red" noteTone={fresh ? 'red' : 'green'} /><Kpi label="Hotspots" value={hot.length} note={hot.map((h) => h.street).join(' · ') || 'No street has 3 reports'} icon={TriangleAlert} tone="amber" noteTone={hot.length ? 'amber' : 'green'} /><Kpi label="Average time to fix" value={s.hours == null ? '–' : `${s.hours} h`} note={s.before.hours == null || s.hours == null ? `Target ${council.sla_hours} h` : `${s.hours <= s.before.hours ? '−' : '+'}${Math.abs(s.hours - s.before.hours).toFixed(1)} h vs ${days} days before`} icon={Clock} tone="green" noteTone={s.hours != null && s.before.hours != null && s.hours > s.before.hours ? 'amber' : 'green'} /><Kpi label="Resolved" value={s.resolved} note={`${pct(s.on_time, s.resolved)} within ${council.sla_hours} h`} icon={CircleCheck} tone="green" /></div>
      <div className="cols">
        <section className="card under"><div className="row between wrap"><div><h2>Report queue</h2><small>{tab === 'done' ? 'Newest first' : 'Least time left first'}</small></div><Seg label="Status" value={tab} set={setTab} items={[['open', 'Open', all.open.length], ['assigned', 'In progress', all.assigned.length], ['done', 'Resolved', all.done.length]]} /></div>
          {list.length ? <div className="grid"><table><thead><tr>{['Report', 'Location', tab === 'done' ? 'Finished' : 'Time left', 'Status', ''].map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{list.map((r) => { const [name, tone] = reportState(r), [left, lt] = due(r); return <tr key={r.id} className={tab === 'done' ? '' : lt === 'red' ? 'red' : lt === 'amber' ? 'amber' : ''}><td><b>{r.code}</b><small>{typeOf(r)}</small></td><td><b>{r.address}</b><small>{wardOf(r.route_id)} · {when(r.created_at)}</small></td><td>{tab === 'done' ? <span className="muted">{r.resolved_at && when(r.resolved_at)}</span> : <b className={lt === 'grey' ? 'muted' : `t-${lt}`}>{left}</b>}</td><td><Tag tone={tab === 'open' && r.confirmed === false ? 'red' : name === 'Overdue' ? 'red' : tone}>{r.confirmed === false && tab !== 'done' ? 'Not fixed' : name}</Tag></td><td><Btn small kind={lt !== 'grey' && tab === 'open' ? '' : 'plain'} href={`/complaints/${r.id}`} >{tab === 'done' ? 'View' : 'Review'}</Btn></td></tr> })}</tbody></table></div> : <Nothing icon={CircleCheck} title={tab === 'done' ? 'Nothing resolved yet' : 'No reports here'} />}</section>
        <section className="card under"><div><h2>Hotspots</h2><small>Streets with the most reports in {days} days</small></div>
          {s.hotspots.length ? <><Map size="mini" fit={s.hotspots.map((h) => h.street).join()} pins={s.hotspots.filter((h) => h.lat != null).slice(0, 3).map((h) => ({ id: h.street, lat: h.lat, lng: h.lng, kind: 'mark', label: h.street }))} /><div className="lines">{s.hotspots.slice(0, 4).map((h, i) => <div key={h.street}><span className={`rank ${h.n >= 3 ? 'red' : 'grey'}`}>{i + 1}</span><span className="grow"><b>{h.street}</b><small>{h.ward}{h.open ? ` · ${h.open} open` : ''}</small></span><b>{h.n} report{h.n > 1 ? 's' : ''}</b></div>)}</div></> : <Nothing icon={MapPin} title="No reports in this period" />}
          <div className="foot"><Btn className="fill" kind="plain" icon={ChartColumn} href="/reports">Open hotspot report</Btn></div></section>
      </div>
    </div>
  </>
}

'use client'
import { ArrowRight, CircleCheck, Clock, Download, MapPin, MessageCircle, TriangleAlert, Truck } from 'lucide-react'
import Link from 'next/link'
import { AlertAction } from '@/lib/alert'
import { useDesk } from '@/lib/desk'
import { Map, truckPins } from '@/lib/Map'
import { at, day, due, pct, REASON, routeState, saveCsv, shift, WASTE } from '@/lib/types'
import { Btn, Dot, Kpi, Nothing, Tag, Top } from '@/lib/ui'

export default function Overview() {
  const { council, fleet, reports, alerts, wards } = useDesk(), run = fleet.filter((f) => f.status === 'active'), due_ = fleet.filter((f) => f.waste), late = run.filter((f) => f.delay_until), sum = (k: 'collected' | 'total') => due_.reduce((n, f) => n + f[k], 0)
  const over = reports.filter((r) => new Date(r.due_at).getTime() < Date.now()).length, top = alerts.find((a) => a.now), pins = truckPins(fleet)
  const csv = () => saveCsv('today', [['Route', 'Area', 'Ward', 'Truck', 'Driver', 'Status', 'Collected', 'Not collected', 'Stops', 'Waste', 'Shift'], ...fleet.map((f) => [f.code, f.area, f.ward, f.truck, f.driver, routeState(f)[0], f.collected, f.missed, f.total, f.waste && WASTE[f.waste][1], shift(f.start_time, f.end_time)])])
  return <>
    <Top over="Operations" title="Fleet overview" sub={[council.name, wards.length > 1 ? `${wards.length} wards` : wards[0], day(new Date(), true)].filter(Boolean).join(' · ')}><Btn kind="plain" icon={Download} onClick={csv}>Export</Btn></Top>
    <div className="body">
      <div className="kpis">
        <Kpi label="Trucks on route" value={`${run.length} / ${due_.length}`} note={`${due_.length} routes collect today`} icon={Truck} noteTone="accent" />
        <Kpi label="Collections completed" value={pct(sum('collected'), sum('total'))} note={`${sum('collected')} of ${sum('total')} stops`} icon={CircleCheck} tone="green" />
        <Kpi label="Delayed routes" value={late.length} note={late.map((f) => `${f.code} ${REASON[f.delay_reason ?? 'other'].toLowerCase()}`).join(' · ') || 'No delays now'} icon={Clock} tone="amber" noteTone={late.length ? 'amber' : 'green'} />
        <Kpi label="Open reports" value={reports.length} note={over ? `${over} overdue` : 'None overdue'} icon={MessageCircle} tone="red" noteTone={over ? 'red' : 'green'} />
      </div>
      {top && <div className={`strip ${top.tone === 'red' ? 'red' : ''}`}><Dot icon={TriangleAlert} size="b" /><span className="grow"><b>{top.title}</b><small>{top.text}</small></span><AlertAction a={top} small={false} /></div>}
      <div className="cols c400">
        <section className="card under"><div className="row between"><span className="row"><h2>Live fleet</h2><Tag tone={pins.length ? 'green' : 'grey'}>{pins.length ? 'GPS live' : 'No truck on the road'}</Tag></span><Link className="go" href="/fleet">Open fleet monitoring<ArrowRight /></Link></div>
          <Map fit={pins.map((p) => p.id).join() || 'none'} pins={pins} />
          <div className="tiles stack" style={{ gap: 12 }}>{fleet.map((f) => { const [name, tone] = routeState(f); return <Link key={f.route_id} href={`/fleet?route=${f.route_id}`}><Dot icon={Truck} size="b" tone={tone === 'red' ? 'red' : undefined} /><span className="grow"><b>{f.code} · {f.truck ?? 'No truck'}</b><small>{[f.zone || f.area, f.delay_until ? REASON[f.delay_reason ?? 'other'] : f.driver ?? 'No driver', f.seen_at && f.status === 'active' ? `Last update ${at(f.seen_at)}` : shift(f.start_time, f.end_time)].join(' · ')}</small></span><Tag tone={tone}>{name}</Tag></Link> })}</div></section>
        <section className="card under"><div><h2>Resident reports</h2><small>{reports.length} open</small></div>
          {reports.length ? <div className="lines">{reports.slice(0, 6).map((r) => { const [name, tone] = r.status === 'assigned' && new Date(r.due_at).getTime() > Date.now() ? ['Scheduled', 'blue' as const] : due(r); return <Link key={r.id} href={`/complaints/${r.id}`}><Dot icon={MapPin} /><span className="grow"><b>{r.address}</b><small>{r.code}</small></span><Tag tone={tone}>{name}</Tag></Link> })}</div> : <Nothing icon={CircleCheck} title="No open reports" />}
          <div className="foot"><Btn className="fill" kind="plain" icon={MessageCircle} href="/complaints">Review reports</Btn></div></section>
      </div>
    </div>
  </>
}

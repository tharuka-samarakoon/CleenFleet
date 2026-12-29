'use client'
import { must } from '@cleenfleet/shared'
import { ArrowRight, CalendarDays, CircleCheck, Clock, Download, MapPin, MessageCircle, Printer, TrendingDown, TrendingUp, TriangleAlert, type LucideIcon } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { db, useLive } from '@/lib/db'
import { useDesk } from '@/lib/desk'
import { at, pct, saveCsv, WASTE, type Stats } from '@/lib/types'
import { Btn, Dot, Loading, Menu, Nothing, Person, Top, wardItems } from '@/lib/ui'

type Row = { name: string; done: number; missed: number }
const MIX = [['wet', '--m1'], ['recycle', '--m2'], ['general', '--m3']] as const
export default function Analytics() {
  const { wards } = useDesk(), [days, setDays] = useState<'7' | '30' | '90'>('30'), [ward, setWard] = useState('')
  const { data: s, error } = useLive<Stats>(`stats-${days}-${ward}`, () => must(db.rpc('council_stats', { p_days: Number(days), p_ward: ward || null })))
  if (!s) return <Loading error={error} />
  const b = s.before, sum = (k: 'collected' | 'skipped' | 'blocked' | 'missed_reports') => s.routes.reduce((n, r) => n + r[k], 0), seen = sum('collected') + sum('skipped') + sum('blocked'), missed = sum('missed_reports'), rate = (x: number, y: number) => (y ? (x / y) * 100 : null), tons = Object.values(s.waste).reduce((n, v) => n + Number(v), 0), period = `Last ${days} days`
  const rows: Row[] = ward ? s.routes.map((r) => ({ name: r.code, done: r.collected, missed: r.skipped + r.blocked })) : wards.map((w) => { const l = s.routes.filter((r) => r.ward === w); return { name: w, done: l.reduce((n, r) => n + r.collected, 0), missed: l.reduce((n, r) => n + r.skipped + r.blocked, 0) } })
  const csv = () => saveCsv('analytics', [['Route', 'Area', 'Ward', 'Trips', 'Collected', 'No bins', 'Blocked', 'Missed pickup reports', 'All reports'], ...s.routes.map((r) => [r.code, r.area, r.ward, r.trips, r.collected, r.skipped, r.blocked, r.missed_reports, r.reports]), [], ['Day', 'Collected', 'No bins', 'Blocked', 'Reports'], ...s.days.map((d) => [d.day, d.collected, d.skipped, d.blocked, d.reports])])
  const top = s.hotspots[0]?.n ?? 1
  return <>
    <Top over="Insights" title="Reports & analytics" sub={`${period} · ${ward || 'All wards'} · Updated ${at(new Date().toISOString())}`}><Menu label="Period" icon={CalendarDays} items={[['7', 'Last 7 days'], ['30', 'Last 30 days'], ['90', 'Last 90 days']].map(([id, name]) => ({ id: id as typeof days, name }))} value={days} set={setDays} /><Menu label="Ward" icon={MapPin} items={wardItems(wards)} value={ward} set={setWard} /><Btn kind="plain" icon={Download} onClick={csv}>CSV</Btn><Btn icon={Printer} onClick={() => print()}>Export PDF</Btn></Top>
    <div className="body">
      <div className="kpis"><Trend label="Collection completion" icon={CircleCheck} now={rate(sum('collected'), seen)} was={rate(b.collected, b.visited)} unit="%" up days={days} /><Trend label="Missed pickup reports" icon={TriangleAlert} now={missed} was={b.visited ? b.missed : null} days={days} /><Trend label="Average time to fix" icon={Clock} now={s.hours} was={b.hours} unit=" h" days={days} /><Trend label="Reports resolved" icon={MessageCircle} now={rate(s.resolved, s.reports)} was={rate(b.resolved, b.reports)} unit="%" up days={days} /></div>
      <div className="cols">
        <section className="card"><div className="row between wrap"><div><h2>Collections by {ward ? 'route' : 'ward'}</h2><small>Stops collected and not collected · {period.toLowerCase()}</small></div><span className="row"><span className="key"><i style={{ background: 'var(--c1)' }} />Collected</span><span className="key"><i style={{ background: 'var(--c2)' }} />Not collected</span></span></div><Bars rows={rows} /></section>
        <section className="card"><div><h2>Top complaint hotspots</h2><small>Reports per street · {period.toLowerCase()}</small></div>{s.hotspots.length ? <div className="stack" style={{ gap: 16 }}>{s.hotspots.slice(0, 5).map((h, i) => <div key={h.street} className="stack" style={{ gap: 8 }}><div className="row" style={{ gap: 10 }}><span className={`rank ${h.n >= 3 ? 'red' : 'grey'}`}>{i + 1}</span><span className="grow"><b>{h.street}</b><small>{h.ward}</small></span><b>{h.n} report{h.n > 1 ? 's' : ''}</b></div><div className="bar"><i style={{ width: `${(h.n / top) * 100}%`, background: h.n >= 3 ? '#dc2626' : 'var(--c1)' }} /></div></div>)}</div> : <Nothing icon={MapPin} title="No reports" />}</section>
      </div>
      <div className="cols eq">
        <section className="card"><div><h2>Waste mix collected</h2><small>{tons.toFixed(1)} tonnes · {period.toLowerCase()}</small></div>{tons ? <><div className="mix" aria-hidden>{MIX.filter(([w]) => s.waste[w]).map(([w, c]) => <i key={w} style={{ width: `${(Number(s.waste[w]) / tons) * 100}%`, background: `var(${c})` }} />)}</div>{MIX.map(([w, c]) => <div className="row between" key={w}><span className="key" style={{ fontSize: 14, color: 'var(--ink)' }}><i style={{ background: `var(${c})` }} />{WASTE[w][1]}</span><span><span className="muted" style={{ marginRight: 12 }}>{Number(s.waste[w] ?? 0).toFixed(1)} t</span><b>{pct(Number(s.waste[w] ?? 0), tons)}</b></span></div>)}</> : <Nothing icon={CircleCheck} title="No weights yet" text="They come from the drivers’ drop-offs." />}</section>
        <section className="card"><div className="row between"><h2>Driver performance</h2><Link className="go" href="/drivers">View all drivers<ArrowRight /></Link></div><div className="grid" style={{ border: 0 }}><table><thead><tr>{['Driver', 'Shifts', 'On time', 'Stops collected', 'Weight'].map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{s.drivers.filter((d) => d.shifts).sort((x, y) => y.shifts - x.shifts).slice(0, 4).map((d) => <tr key={d.id}><td><Person size="s" name={d.name} sub={d.code} /></td><td>{d.shifts}</td><td><b className={d.on_time / d.shifts >= 0.9 ? 't-green' : 't-amber'}>{pct(d.on_time, d.shifts)}</b></td><td>{pct(d.collected, d.stops)}</td><td>{Number(d.weight).toFixed(1)} t</td></tr>)}</tbody></table></div></section>
      </div>
    </div>
  </>
}
function Trend({ label, icon, now, was, unit = '', up, days }: { label: string; icon: LucideIcon; now: number | null; was: number | null; unit?: string; up?: boolean; days: string }) {
  const f = (n: number) => `${Number(n.toFixed(1))}${unit}`, d = now != null && was != null ? now - was : null, good = d == null || Math.abs(d) < 0.05 ? null : d > 0 === Boolean(up), I = d != null && d < 0 ? TrendingDown : TrendingUp
  return <div className="card kpi"><div className="row between"><span>{label}</span><Dot icon={icon} /></div><span className="num">{now == null ? '–' : f(now)}</span><small className="row" style={{ gap: 6 }}>{d == null ? 'No earlier data to compare' : good == null ? `Same as the ${days} days before` : <><span className={good ? 't-green' : 't-red'} style={{ display: 'inline-flex', gap: 5, alignItems: 'center', fontWeight: 700 }}><I style={{ width: 14, height: 14 }} />{d > 0 ? '+' : '−'}{f(Math.abs(d))}</span>vs {days} days before</>}</small></div>
}
/** Two bars for each ward on the same scale. */
function Bars({ rows }: { rows: Row[] }) {
  const [on, setOn] = useState<number | null>(null), W = 720, H = 270, L = 44, B = 28, T = 20, h = H - B - T, band = (W - L) / Math.max(rows.length, 1), w = 24
  const top = Math.max(0, ...rows.flatMap((r) => [r.done, r.missed])), raw = Math.max(top, 4) / 4, mag = 10 ** Math.floor(Math.log10(raw)), step = Math.max(1, [1, 2, 2.5, 5, 10].map((k) => k * mag).find((k) => k >= raw && Number.isInteger(k))!), max = step * 4, y = (v: number) => T + h - (v / max) * h
  if (!top) return <Nothing icon={CircleCheck} title="No trips in this period" />
  const bar = (x: number, v: number, fill: string) => { const hh = Math.max((v / max) * h, v ? 2 : 0), r = Math.min(4, hh); return <path d={`M${x} ${T + h}V${T + h - hh + r}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}V${T + h}z`} fill={fill} /> }, r = on == null ? null : rows[on]
  return (
    <div className="chart" onMouseLeave={() => setOn(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Stops collected and not collected">
        {[0, 1, 2, 3, 4].map((k) => <g key={k} pointerEvents="none"><line x1={L} x2={W} y1={y(k * step)} y2={y(k * step)} stroke="var(--line)" /><text x={L - 8} y={y(k * step) + 4} textAnchor="end">{k * step}</text></g>)}
        {rows.map((x, i) => { const c = L + band * (i + 0.5); return <g key={x.name} tabIndex={0} aria-label={`${x.name}: ${x.done} collected, ${x.missed} not collected`} onMouseEnter={() => setOn(i)} onFocus={() => setOn(i)} onBlur={() => setOn(null)}><rect className="hit" x={L + band * i} y={T} width={band} height={h} opacity={0.5} />{bar(c - w - 1, x.done, 'var(--c1)')}{bar(c + 1, x.missed, 'var(--c2)')}<text className="v" x={c - w / 2 - 1} y={y(x.done) - 6} textAnchor="middle">{x.done}</text><text className="v" x={c + w / 2 + 1} y={y(x.missed) - 6} textAnchor="middle">{x.missed}</text><text x={c} y={H - 8} textAnchor="middle">{x.name}</text></g> })}
      </svg>
      {r && <div className="tip" style={{ left: `${Math.min(88, Math.max(12, ((L + band * (on! + 0.5)) / W) * 100))}%`, top: `${((y(Math.max(r.done, r.missed)) - 22) / H) * 100}%` }}><b>{r.name}</b><br />{r.done} collected · {pct(r.done, r.done + r.missed)}<br />{r.missed} not collected</div>}
    </div>
  )
}

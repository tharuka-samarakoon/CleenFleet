import type { Complaint, ComplaintType, Council, Handover, Incident, Notice, StaffTitle, Waste } from '@cleenfleet/types'
import type { Tone } from '@cleenfleet/shared'

/** One row of the fleet_today() database function. */
export interface Fleet {
  route_id: string; code: string; area: string; ward: string; zone: string; truck: string | null; truck_id: string | null; plate: string | null; model: string | null; driver: string | null; driver_id: string | null; driver_code: string | null; photo: string | null; phone: string | null
  battery: number | null; accuracy: number | null; weight: number | null; ended_at: string | null; crew: string[] | null; status: 'none' | 'active' | 'completed'; trip_id: string | null; started_at: string | null; total: number; collected: number; missed: number
  lat: number | null; lng: number | null; seen_at: string | null; stale: boolean; delay_until: string | null; delay_reason: Incident | null; waste: Waste | null; start_time: string | null; end_time: string | null; late_start: boolean
}
/** The answer of the council_stats() database function. */
export interface Stats {
  days: { day: string; collected: number; skipped: number; blocked: number; reports: number }[]
  routes: { id: string; code: string; area: string; ward: string; zone: string; trips: number; collected: number; skipped: number; blocked: number; missed_reports: number; reports: number }[]
  drivers: { id: string; code: string; name: string; shifts: number; collected: number; stops: number; on_time: number; weight: number }[]
  waste: Partial<Record<Waste, number>>; hotspots: { street: string; ward: string; lat: number; lng: number; n: number; open: number }[]; before: { collected: number; visited: number; reports: number; missed: number; resolved: number; hours: number | null }
  reports: number; resolved: number; on_time: number; overdue: number; hours: number | null
}
export type Report = Complaint
export const TYPE: Record<ComplaintType, string> = { missed: 'Missed collection', overflow: 'Overflowing bin', dumping: 'Illegal dumping', other: 'Other' }
export const typeOf = (c: Pick<Report, 'type' | 'other'>) => (c.type === 'other' ? c.other || 'Other' : TYPE[c.type])
export const REASON: Record<Incident, string> = { traffic: 'Traffic', roadblock: 'Road blocked', breakdown: 'Vehicle breakdown', weather: 'Bad weather', emergency: 'Emergency', other: 'Other problem' }
export const WASTE: Record<Waste, [string, string, Tone]> = { wet: ['Wet', 'Wet & Organic', 'green'], recycle: ['Recycl.', 'Recyclables', 'blue'], general: ['General', 'General waste', 'grey'] }
export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
export const TITLE: Record<StaffTitle, [string, string]> = { admin: ['Council admin', 'Everything, including staff and settings'], supervisor: ['Ward supervisor', 'Everything except staff and settings'], dispatcher: ['Dispatcher', 'Everything except staff and settings'], viewer: ['Viewer', 'Can look, cannot change'] }

export const hm = (t: string | null | undefined) => t?.slice(0, 5) ?? ''
export const shift = (a: string | null, b: string | null) => (a && b ? `${hm(a)} – ${hm(b)}` : 'No collection today')
export const at = (d: string) => new Date(d).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
export const day = (d: string | Date, long = false) => new Date(typeof d === 'string' && d.length === 10 ? `${d}T12:00` : d).toLocaleDateString('en-GB', long ? { weekday: 'long', day: 'numeric', month: 'short' } : { day: '2-digit', month: 'short', year: 'numeric' })
export const when = (d: string) => { const x = new Date(d), y = new Date(Date.now() - 864e5); return `${x.toDateString() === new Date().toDateString() ? 'Today' : x.toDateString() === y.toDateString() ? 'Yesterday' : x.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}, ${at(d)}` }
export const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Colombo' })
export const span = (ms: number) => { const m = Math.max(0, Math.round(ms / 6e4)), h = Math.floor(m / 60); return h >= 48 ? `${Math.floor(h / 24)} days` : h ? `${h} h${m % 60 ? ` ${m % 60} m` : ''}` : `${m} min` }
export const short = (name: string) => { const [a, ...b] = name.trim().split(/\s+/); return b.length ? `${a} ${b.at(-1)![0]}.` : a }
export const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : '–')
export const km = (s: { lat: number; lng: number }[]) => s.slice(1).reduce((n, p, i) => { const q = s[i], r = Math.PI / 180, h = Math.sin(((p.lat - q.lat) * r) / 2) ** 2 + Math.cos(p.lat * r) * Math.cos(q.lat * r) * Math.sin(((p.lng - q.lng) * r) / 2) ** 2; return n + 12742 * Math.asin(Math.sqrt(h)) }, 0)

/** What the council should know about a route right now. */
export function routeState(f: Fleet): [string, Tone] {
  if (f.status === 'active') return f.stale ? ['No signal', 'amber'] : f.delay_until ? ['Delayed', 'red'] : ['On time', 'green']
  if (f.status === 'completed') return f.collected + f.missed < f.total ? [`${f.total - f.collected - f.missed} stops left`, 'amber'] : ['Finished', 'green']
  return f.late_start && f.driver ? ['Not started', 'red'] : ['Idle', 'grey']
}
export function due(c: Pick<Report, 'due_at'>): [string, Tone] {
  const ms = new Date(c.due_at).getTime() - Date.now()
  return ms < 0 ? [`Overdue ${span(-ms)}`, 'red'] : [`${span(ms)} left`, ms < 4 * 36e5 ? 'amber' : 'grey']
}
export function reportState(c: Pick<Report, 'status' | 'due_at'>): [string, Tone] {
  if (c.status === 'resolved') return ['Resolved', 'green']
  if (c.status === 'closed') return ['Not valid', 'grey']
  if (new Date(c.due_at).getTime() < Date.now()) return ['Overdue', 'red']
  return c.status === 'assigned' ? ['Scheduled', 'blue'] : ['Open', 'red']
}
export interface Alert { id: string; tone: 'red' | 'amber' | 'blue'; kind: 'handover' | 'signal' | 'emergency' | 'delay' | 'battery' | 'driver' | 'late' | 'sla' | 'password'; title: string; text: string; tag: string; at: string | null; route?: Fleet; handover?: Handover; report?: Report; notice?: Notice; now: boolean }

/** Everything that needs a person. The council can turn some rules off in Settings. */
export function alertsOf(fleet: Fleet[], reports: Report[], handovers: Handover[], notices: Notice[], council: Council): Alert[] {
  const out: Alert[] = [], on = (k: string) => council.rules[k] !== false
  for (const f of fleet) {
    const h = handovers.find((x) => x.route_id === f.route_id), name = f.truck ?? f.code, base = { route: f, handover: h }
    if (h) out.push({ ...base, id: `h${h.id}`, kind: 'handover', tone: 'red', now: true, title: `Driver handover · ${name}`, text: `Route ${f.code} · ${f.driver ?? 'No driver'}${h.reason ? ` · ${h.reason}` : ''}. Choose who takes over.`, tag: 'Action needed', at: h.created_at })
    if (f.status === 'active' && f.delay_until && f.delay_reason === 'emergency') out.push({ ...base, id: `e${f.trip_id}`, kind: 'emergency', tone: 'red', now: true, title: `Emergency · ${name}`, text: `Route ${f.code} · ${f.driver}. Call the driver now.`, tag: 'Action needed', at: null })
    else if (f.status === 'active' && f.delay_until) out.push({ ...base, id: `d${f.trip_id}`, kind: 'delay', tone: 'amber', now: false, title: `Delay sent · Route ${f.code}`, text: `${REASON[f.delay_reason ?? 'other']} reported by the driver. Residents see a delay until ${at(f.delay_until)}.`, tag: 'Residents told', at: null })
    if (f.stale && !h && on('stale')) out.push({ ...base, id: `s${f.trip_id}`, kind: 'signal', tone: 'red', now: true, title: `Truck stopped sending · ${name}`, text: `Route ${f.code} · ${f.driver} · last signal ${f.seen_at ? at(f.seen_at) : '–'}. Residents see “location paused” instead of a wrong ETA.`, tag: 'Action needed', at: f.seen_at })
    if (f.status === 'active' && f.battery != null && f.battery <= 20) out.push({ ...base, id: `b${f.trip_id}`, kind: 'battery', tone: 'amber', now: f.battery <= 5, title: `Driver phone battery ${f.battery}% · ${f.driver_code}`, text: `${f.driver} · stops stay saved on the phone if it switches off.`, tag: 'Watching', at: f.seen_at })
    if (f.waste && (!f.driver || !f.truck) && on('nodriver')) out.push({ ...base, id: `n${f.route_id}`, kind: 'driver', tone: 'amber', now: true, title: `Route ${f.code} has no ${f.driver ? 'truck' : 'driver'}`, text: `Collection is due today, ${shift(f.start_time, f.end_time)}.`, tag: 'Not assigned', at: null })
    else if (f.late_start && f.driver) out.push({ ...base, id: `l${f.route_id}`, kind: 'late', tone: 'amber', now: true, title: `Route ${f.code} has not started`, text: `${f.driver} · planned for ${shift(f.start_time, f.end_time)}.`, tag: 'Late', at: null })
  }
  if (on('sla')) for (const r of reports) if (new Date(r.due_at).getTime() < Date.now()) out.push({ id: `r${r.id}`, kind: 'sla', tone: 'red', now: true, report: r, title: `Report overdue · ${r.code}`, text: `${typeOf(r)} · ${r.address}. ${due(r)[0]}.`, tag: 'Overdue', at: r.due_at })
  for (const n of notices) if (n.kind === 'password' && !n.read_at) out.push({ id: `p${n.id}`, kind: 'password', tone: 'blue', now: false, notice: n, title: `Password request · ${n.data.driver}`, text: 'The driver forgot the password. Check who is asking, then set a new one.', tag: 'Request', at: n.created_at })
  return out.sort((a, b) => Number(b.now) - Number(a.now) || (b.at ?? '').localeCompare(a.at ?? ''))
}
export function saveCsv(name: string, rows: (string | number | null | undefined)[][]) {
  // A leading = + - @ would run as a formula in Excel.
  const cell = (v: string | number | null | undefined) => `"${String(v ?? '').replace(/"/g, '""').replace(/^(?=[=+\-@])/, typeof v === 'string' ? "'" : '')}"`
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map((r) => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv' })); a.download = `cleenfleet-${name}-${today()}.csv`; a.click(); URL.revokeObjectURL(a.href)
}

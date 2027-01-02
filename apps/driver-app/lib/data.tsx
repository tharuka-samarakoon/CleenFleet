import AsyncStorage from '@react-native-async-storage/async-storage'
import { must, StopQueue, type QueuedStop } from '@cleenfleet/shared'
import type { Complaint, Council, Crew, Driver, DriverCheck, Handover, Notice, PickupLog, PickupStatus, Point, Profile, Route, Slot, Stop, Trip, Truck, Waste } from '@cleenfleet/types'
import { db, sendPhoto, toast, useApp, useLive } from '@cleenfleet/ui'
import * as Speech from 'expo-speech'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AppState } from 'react-native'
import { useBattery, useGps } from './gps'

export interface Work {
  me: Profile; driver: Driver; council: Council; route: Route | null; truck: Truck | null; slots: Slot[]; slot: Slot | null; stops: Stop[]; trip: Trip | null; logs: PickupLog[]; extra: Complaint[]; crew: Crew[]
  check: DriverCheck | null; handover: Handover | null; stats: { shifts: number; on_time: number | null; rating: number | null; rating_count: number }; notices: Notice[]
}
export interface Prefs { voice: boolean; remind: boolean; saver: boolean }
/** What the driver filled in before the shift. */
export interface Plan { waste: Waste | null; crew: string[] | null; checks: Record<string, boolean>; photo: string | null }
export interface Draft { trip: string; stop: string; text: string; uri: string | null }
export type Mark = Stop & { status: PickupStatus | null; at: string | null; queued: boolean; note: string | null; photo: boolean }

const isToday = (d: string) => new Date(d).toDateString() === new Date().toDateString()
const localDay = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
export const metres = (a: Point, b: Point) => { const r = Math.PI / 180, x = (b.lng - a.lng) * r * Math.cos(((a.lat + b.lat) / 2) * r), y = (b.lat - a.lat) * r; return Math.hypot(x, y) * 6371000 }

async function load(id: string): Promise<Work> {
  const [me, driver, routes, trips, checks, handovers, stats, notices] = await Promise.all([
    must<Profile>(db.from('profiles').select('*').eq('id', id).single()), must<Driver>(db.from('drivers').select('*').eq('id', id).single()),
    must<Route[]>(db.from('routes').select('*').eq('driver_id', id)), must<Trip[]>(db.from('trips').select('*').eq('driver_id', id).order('started_at', { ascending: false }).limit(1)),
    must<DriverCheck[]>(db.from('driver_checks').select('*').eq('driver_id', id).eq('day', localDay())), must<Handover[]>(db.from('handovers').select('*').order('created_at', { ascending: false }).limit(1)),
    must<Work['stats']>(db.rpc('driver_stats')), must<Notice[]>(db.from('notifications').select('*').order('created_at', { ascending: false }).limit(40)),
  ])
  const council = await must<Council>(db.from('councils').select('*').eq('id', driver.council_id).single())
  const route = routes[0] ?? null, last = trips[0], trip = last && route && last.route_id === route.id && (last.status === 'active' || isToday(last.started_at)) ? last : null
  const base = { me, driver, council, route, check: checks[0] ?? null, handover: handovers[0] && isToday(handovers[0].created_at) ? handovers[0] : null, stats, notices }
  if (!route) return { ...base, truck: null, slots: [], slot: null, stops: [], trip: null, logs: [], extra: [], crew: [] }
  const [trucks, stops, slots, logs, extra, crew] = await Promise.all([
    route.truck_id ? must<Truck[]>(db.from('trucks').select('*').eq('id', route.truck_id)) : [], must<Stop[]>(db.from('route_stops').select('id,route_id,seq,name,lat,lng').eq('route_id', route.id).order('seq')),
    must<Slot[]>(db.from('schedules').select('*').eq('route_id', route.id)), trip ? must<PickupLog[]>(db.from('pickup_logs').select('*').eq('trip_id', trip.id)) : [],
    must<Complaint[]>(db.from('complaints').select('*').eq('assigned_route', route.id).eq('status', 'assigned').order('created_at')), must<Crew[]>(db.from('crew').select('*').eq('route_id', route.id).order('code')),
  ])
  return { ...base, truck: trucks[0] ?? null, slots, slot: slots.find((s) => s.dow === new Date().getDay()) ?? null, stops, trip, logs, extra, crew }
}

function useValue(userId: string) {
  const { x, lang } = useApp()
  const { data: w, offline, at, error, reload } = useLive<Work>(`work.${userId}`, () => load(userId), [
    { table: 'trips', filter: `driver_id=eq.${userId}` },
    { table: 'driver_checks', filter: `driver_id=eq.${userId}` },
    { table: 'notifications', filter: `user_id=eq.${userId}` },
    { table: 'complaints' },
  ])
  const queue = useMemo(() => new StopQueue(db, AsyncStorage), []), [items, setItems] = useState(queue.items)
  // Taps stay on screen until the server's own list shows them. Without this the last stop would flash back as "next" and could be marked twice.
  const [taps, setTaps] = useState<Record<string, QueuedStop>>({})

  const settle = useCallback((refused: string | null) => { if (refused) { toast(refused, undefined, undefined, true); setTaps(Object.fromEntries(queue.items.map((q) => [q.stop, q]))) } return reload() }, [queue, reload])
  const flush = useCallback(async () => { if (queue.items.length) await settle(await queue.flush()) }, [queue, settle])
  useEffect(() => {
    queue.onChange = () => { setItems([...queue.items]); setTaps((p) => ({ ...p, ...Object.fromEntries(queue.items.map((q) => [q.stop, q])) })) }
    queue.load().then(flush)
    const tick = setInterval(() => queue.items.length && flush(), 10000), app = AppState.addEventListener('change', (s) => s === 'active' && flush())
    return () => { clearInterval(tick); app.remove() }
  }, [queue, flush])

  const trip = w?.trip ?? null, active = trip?.status === 'active'
  useEffect(() => { if (w) setTaps((p) => Object.fromEntries(Object.entries(p).filter(([stop, q]) => queue.items.includes(q) || (q.trip === w.trip?.id && (w.logs.find((l) => l.stop_id === stop)?.status ?? null) !== q.status)))) }, [w, queue])

  // Photos and notes wait on the phone until their stop has reached the council.
  const [drafts, setDrafts] = useState<Draft[]>([]), notes = useRef<Draft[]>([]), sending = useRef(false)
  const keep = (d: Draft[]) => { notes.current = d; setDrafts(d); AsyncStorage.setItem('cf.data.notes', JSON.stringify(d)) }
  useEffect(() => { AsyncStorage.getItem('cf.data.notes').then((v) => v && keep(JSON.parse(v))) }, [])
  useEffect(() => {
    const due = w && !offline && !sending.current ? notes.current.find((d) => d.trip === w.trip?.id && w.logs.some((l) => l.stop_id === d.stop)) : null
    if (!due) return
    sending.current = true
    ;(async () => { const path = due.uri ? await sendPhoto(userId, due.uri) : null; await must(db.rpc('note_pickup', { p_trip: due.trip, p_stop: due.stop, p_note: due.text, p_photo: path })); keep(notes.current.filter((d) => d !== due)); reload() })().catch(() => {}).finally(() => { sending.current = false })
  }, [w, offline, drafts, reload, userId])
  const note = (stop: string, text: string, uri: string | null) => trip && keep([...notes.current.filter((d) => d.stop !== stop), ...(text.trim() || uri ? [{ trip: trip.id, stop, text: text.trim(), uri }] : [])])

  // What the driver tapped wins over what the server knew, until it has been sent.
  const stops = useMemo<Mark[]>(() => (w?.stops ?? []).map((s) => {
    const tap = taps[s.id], q = tap?.trip === trip?.id ? tap : undefined, log = w!.logs.find((l) => l.stop_id === s.id), d = drafts.find((n) => n.stop === s.id && n.trip === trip?.id)
    return { ...s, status: q ? q.status : log?.status ?? null, at: q ? q.at : log?.logged_at ?? null, queued: items.some((i) => i.stop === s.id), note: d?.text || log?.note || null, photo: Boolean(d?.uri || log?.photo_path) }
  }), [w, items, taps, trip?.id, drafts])
  const next = stops.find((s) => !s.status) ?? null, left = stops.filter((s) => !s.status).length

  const [prefs, setPrefs] = useState<Prefs>({ voice: true, remind: true, saver: true })
  useEffect(() => { AsyncStorage.getItem('cf.driver').then((v) => v && setPrefs((p) => ({ ...p, ...JSON.parse(v) }))) }, [])
  const setPref = (k: keyof Prefs, v: boolean) => setPrefs((p) => { const n = { ...p, [k]: v }; AsyncStorage.setItem('cf.driver', JSON.stringify(n)); return n })
  const battery = useBattery(), [saving, setSaving] = useState(false), low = prefs.saver && battery.level != null && battery.level <= 20 && !battery.charging
  const gps = useGps(active, next ?? stops[stops.length - 1] ?? null, stops[0] ?? null, battery.level, saving || low)

  // The next stop is spoken, and once more when the truck is about 100 m away.
  const say = useCallback((text: string) => { try { Speech.stop(); Speech.speak(text, { language: { en: 'en-GB', si: 'si-LK', ta: 'ta-LK' }[lang] }) } catch { /* No voice on this phone. */ } }, [lang])
  const spoken = useRef(''), warned = useRef('')
  useEffect(() => { if (!active || !next || spoken.current === next.id) return; const first = !spoken.current; spoken.current = next.id; if (prefs.voice && !first) say(x(`Next stop, ${next.name}`, `ඊළඟ නැවතුම ${next.name}`, `அடுத்த நிறுத்தம் ${next.name}`)) }, [active, next, prefs.voice, say, x])
  useEffect(() => { if (!active || !next || !gps.at || !prefs.remind || warned.current === next.id || metres(gps.at, next) > 100) return; warned.current = next.id; toast(x(`${next.name} is close`, `${next.name} ළඟයි`, `${next.name} அருகில்`), undefined, x('About 100 m', 'මීටර් 100ක් විතර', 'சுமார் 100 மீ')); if (prefs.voice) say(x(`${next.name} is ahead`, `${next.name} ළඟයි`, `${next.name} அருகில்`)) }, [active, next, gps.at, prefs, say, x])

  const mark = async (stop: string, status: PickupStatus | null) => { if (trip) await settle(await queue.add({ trip: trip.id, stop, status, at: new Date().toISOString() })) }
  const [plan, setPlan] = useState<Plan>({ waste: null, crew: null, checks: {}, photo: null })
  const km = stops.slice(1).reduce((n, s, i) => n + metres(stops[i], s), 0) / 1000
  const finished = Boolean(trip) && !active && (left === 0 || trip!.dropoff_status !== 'none')
  return { userId, w, offline, at, error, reload, trip, active, stops, next, left, waiting: items.length, mark, flush, gps, battery, saving, setSaving, prefs, setPref, drafts, note, plan, setPlan, km, finished, waste: trip?.waste ?? plan.waste ?? w?.slot?.waste ?? null, unread: w?.notices.filter((n) => !n.read_at).length ?? 0 }
}
const Ctx = createContext<ReturnType<typeof useValue>>(null as never)
export const useDriver = () => useContext(Ctx)
export const DriverData = ({ userId, children }: { userId: string; children: ReactNode }) => <Ctx.Provider value={useValue(userId)}>{children}</Ctx.Provider>

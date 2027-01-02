import AsyncStorage from '@react-native-async-storage/async-storage'
import { must, upcoming, type Lang } from '@cleenfleet/shared'
import type { Complaint, Notice, PickupLog, Profile, ResidentHome, Slot, Stop, Trip } from '@cleenfleet/types'
import { db, useApp, useLive } from '@cleenfleet/ui'
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Platform } from 'react-native'
import { alertNow, allowed, askToNotify, defaults, joinPush, planReminders, type Alerts } from './reminders'

export interface Prefs { miles: boolean; traffic: boolean; follow: boolean }
export interface PastPickup { date: string; waste: Slot['waste']; status: PickupLog['status'] | 'missed'; at: string | null }

/** The last four weeks at this home: the timetable next to what the crew really did. */
async function past(route: string, stop: string): Promise<PastPickup[]> {
  const from = new Date(Date.now() - 28 * 864e5).toISOString().slice(0, 10)
  const trips = await must<Trip[]>(db.from('trips').select('*').eq('route_id', route).gte('trip_date', from).order('trip_date', { ascending: false }))
  if (!trips.length) return []
  const logs = await must<PickupLog[]>(db.from('pickup_logs').select('*').eq('stop_id', stop).in('trip_id', trips.map((t) => t.id)))
  return trips.filter((t) => t.status === 'completed' || logs.some((l) => l.trip_id === t.id)).map((t) => { const l = logs.find((x) => x.trip_id === t.id); return { date: t.trip_date, waste: t.waste ?? 'general', status: l?.status ?? 'missed', at: l?.logged_at ?? null } })
}

function useValue(userId: string) {
  const { lang } = useApp()
  const first = useLive<ResidentHome>(`home.${userId}`, () => must(db.rpc('resident_home')), [
    { table: 'notifications', filter: `user_id=eq.${userId}` },
    { table: 'complaints', filter: `resident_id=eq.${userId}` },
  ])
  const me = useLive<Profile>(`me.${userId}`, () => must(db.from('profiles').select('*').eq('id', userId).single() as never), [], 300000)
  const h = first.data?.needs_home === false ? first.data : null, route = h?.route.id ?? null, stop = h?.stop.id ?? null, trip = h?.trip_id ?? null
  const slots = useLive<Slot[]>(`slots.${route}`, async () => (route ? must(db.from('schedules').select('*').eq('route_id', route).order('dow')) : []), [
    { table: 'notifications', filter: `user_id=eq.${userId}` },
  ], 30000)
  const notices = useLive<Notice[]>(`notices.${userId}`, () => must(db.from('notifications').select('*').order('created_at', { ascending: false }).limit(40)), [{ table: 'notifications', filter: `user_id=eq.${userId}` }])
  const reports = useLive<Complaint[]>(`reports.${userId}`, () => must(db.from('complaints').select('*').order('created_at', { ascending: false })), [{ table: 'complaints', filter: `resident_id=eq.${userId}` }])
  const stops = useLive<Stop[]>(`stops.${route}`, async () => (route ? must(db.from('route_stops').select('id,route_id,seq,name,lat,lng').eq('route_id', route).order('seq')) : []), [], 600000)
  const logs = useLive<PickupLog[]>(`logs.${trip}`, async () => (trip ? must(db.from('pickup_logs').select('*').eq('trip_id', trip)) : []), trip ? [{ table: 'pickup_logs', filter: `route_id=eq.${route}` }] : [])
  const history = useLive<PastPickup[]>(`past.${stop}`, async () => (route && stop ? past(route, stop) : []), [], 600000)

  // Listen to this home's route only, and to the truck only while a trip is running.
  const reload = first.reload
  useEffect(() => {
    if (!route) return
    const f = { schema: 'public', filter: `route_id=eq.${route}` } as const
    let ch = db.channel(`route-${route}-${trip ?? 'idle'}`).on('postgres_changes', { ...f, event: '*', table: 'trips' }, reload)
    if (trip) ch = ch.on('postgres_changes', { ...f, event: '*', table: 'truck_locations' }, reload).on('postgres_changes', { ...f, event: '*', table: 'pickup_logs' }, reload)
    ch.subscribe()
    return () => { db.removeChannel(ch) }
  }, [route, trip, reload])

  const alerts: Alerts = useMemo(() => ({ ...defaults, ...me.data?.alerts }), [me.data])
  const setAlert = async (k: keyof Alerts, v: boolean) => { if (v && Platform.OS !== 'web') await askToNotify(); await must(db.from('profiles').update({ alerts: { ...alerts, [k]: v } }).eq('id', userId)); await me.reload() }
  const slotKey = JSON.stringify([slots.data, alerts])
  useEffect(() => {
    if (!slots.data?.length || !me.data) return
    (async () => { if (Platform.OS !== 'web') await askToNotify(); await planReminders(slots.data!, alerts, lang); await joinPush(userId, lang) })().catch(() => {})
  }, [slotKey, lang]) // eslint-disable-line react-hooks/exhaustive-deps

  const seen = useRef<Set<string> | null>(null)
  useEffect(() => {
    if (!notices.data) return
    if (seen.current) for (const n of notices.data) if (!seen.current.has(n.id) && allowed(alerts, n.kind)) { const [title, body] = noticeText(lang, n); alertNow(title, body) }
    seen.current = new Set(notices.data.map((n) => n.id))
  }, [notices.data, lang]) // eslint-disable-line react-hooks/exhaustive-deps

  const [prefs, setPrefs] = useState<Prefs>({ miles: false, traffic: false, follow: true })
  useEffect(() => { AsyncStorage.getItem('cf.prefs').then((v) => v && setPrefs((p) => ({ ...p, ...JSON.parse(v) }))) }, [])
  const setPref = (p: Partial<Prefs>) => { const n = { ...prefs, ...p }; setPrefs(n); AsyncStorage.setItem('cf.prefs', JSON.stringify(n)) }

  // "Alert me when 5 min away" rings once, for this trip only.
  const [five, setFive] = useState<string | null>(null)
  useEffect(() => {
    if (!five || !h?.eta || h.trip_id !== five || new Date(h.eta).getTime() - Date.now() > 5 * 60000) return
    setFive(null); alertNow(lang === 'en' ? 'Your truck is about 5 minutes away' : lang === 'si' ? 'ට්‍රක් එක විනාඩි 5කින් විතර එනවා' : 'வண்டி சுமார் 5 நிமிடத்தில் வரும்')
  }, [five, h?.eta, h?.trip_id, lang])

  // The route log remains the crew's record. A later recovery applies to this household only.
  const recovered = (reports.data ?? []).filter((r) => r.type === 'missed' && r.status === 'resolved'
    && r.pickup_stop_id === stop && r.route_id === route && r.resolved_at)
  const pickups = (history.data ?? []).map((visit) => {
    const report = recovered.find((r) => r.pickup_date === visit.date && (!r.waste || r.waste === visit.waste))
    return report ? { ...visit, status: 'collected' as const, at: report.resolved_at } : visit
  })
  const days = useMemo(() => upcoming(slots.data ?? [], 28), [JSON.stringify(slots.data)]) // eslint-disable-line react-hooks/exhaustive-deps
  const line = (stops.data ?? []).map((s) => ({ ...s, log: logs.data?.find((l) => l.stop_id === s.id) ?? null }))
  return { userId, home: first, me, alerts, setAlert, slots: slots.data ?? [], days, notices, reports, line, history: pickups, prefs, setPref, five, setFive, unread: notices.data?.filter((n) => !n.read_at).length ?? 0 }
}
const Ctx = createContext<ReturnType<typeof useValue>>(null as never)
export const useResident = () => useContext(Ctx)
export const ResidentData = ({ userId, children }: { userId: string; children: ReactNode }) => <Ctx.Provider value={useValue(userId)}>{children}</Ctx.Provider>

export function noticeText(lang: Lang, n: Notice): [string, string] {
  const x = (en: string, si: string, ta: string) => (lang === 'en' ? en : lang === 'si' ? si : ta), d = n.data, code = d.code ? `#${d.code}` : ''
  switch (n.kind) {
    case 'announcement': return [d.title, d.body ?? '']
    case 'started': return [x('Collection Started', 'කසළ එකතුව පටන් ගත්තා', 'சேகரிப்பு தொடங்கியது'), x('Your truck is on the road. Please get your bins ready.', 'ට්‍රක් එක පාරේ. බඳුන් ලෑස්ති කරගන්න.', 'வண்டி புறப்பட்டது. தொட்டிகளைத் தயார் செய்யுங்கள்.')]
    case 'near': return [x('Truck Nearby', 'ට්‍රක් එක ළඟයි', 'வண்டி அருகில்'), x(`The truck is about ${d.metres ?? 500} m away. Please place your bins outside now.`, `ට්‍රක් එක මීටර් ${d.metres ?? 500}ක් විතර දුරින්. දැන් බඳුන් එළියට තියන්න.`, `வண்டி சுமார் ${d.metres ?? 500} மீ தொலைவில். தொட்டிகளை வெளியே வைக்கவும்.`)]
    case 'soon': return [x('Arriving in 15 minutes', 'විනාඩි 15කින් එනවා', '15 நிமிடத்தில் வரும்'), x('The truck should reach your street soon.', 'ට්‍රක් එක ඉක්මනින් ඔබේ පාරට එනවා.', 'வண்டி விரைவில் உங்கள் தெருவுக்கு வரும்.')]
    case 'delay': return [x('Truck Running Late', 'ට්‍රක් එක ප්‍රමාදයි', 'வண்டி தாமதம்'), x(`About ${d.minutes} minutes late (${d.reason}).`, `විනාඩි ${d.minutes}ක් විතර ප්‍රමාදයි.`, `சுமார் ${d.minutes} நிமிடம் தாமதம்.`)]
    case 'schedule': return [x('Collection Updated', 'කාලසටහන වෙනස් වුණා', 'அட்டவணை மாறியது'), x('Your pickup days or times have changed.', 'කසළ ගන්න දවස් හෝ වේලාවන් වෙනස් වුණා.', 'சேகரிப்பு நாட்கள் அல்லது நேரம் மாறியது.')]
    case 'assigned': return [x('Crew Assigned', 'කණ්ඩායමක් එනවා', 'குழு நியமிக்கப்பட்டது'), x(`A crew is coming for your report ${code}.`, `ඔබේ පැමිණිල්ල ${code} සඳහා කණ්ඩායමක් එනවා.`, `உங்கள் புகார் ${code} க்காக குழு வருகிறது.`)]
    case 'resolved': return [x('Report Resolved', 'පැමිණිල්ල විසඳුවා', 'புகார் தீர்க்கப்பட்டது'), x(`Your report ${code} was resolved by the council.`, `ඔබේ පැමිණිල්ල ${code} සභාව විසඳුවා.`, `உங்கள் புகார் ${code} சபையால் தீர்க்கப்பட்டது.`)]
    case 'closed': return [x('Report Closed', 'පැමිණිල්ල වසා ඇත', 'புகார் மூடப்பட்டது'), x(`The council closed your report ${code}. Open it to see why.`, `සභාව ${code} පැමිණිල්ල වසා දැම්මා.`, `சபை ${code} புகாரை மூடியது.`)]
    default: return [n.kind, code]
  }
}

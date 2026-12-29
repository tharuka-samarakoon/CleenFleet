import AsyncStorage from '@react-native-async-storage/async-storage'
import type { Point } from '@cleenfleet/types'
import { db, isLocal } from '@cleenfleet/ui'
import * as Battery from 'expo-battery'
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake'
import * as Location from 'expo-location'
import { useCallback, useEffect, useRef, useState } from 'react'

const EVERY = 15000
export type GpsState = 'off' | 'wait' | 'on' | 'denied' | 'lost'

/** Phone battery in percent, or null when the phone does not say. */
export function useBattery() {
  const [b, set] = useState<{ level: number | null; charging: boolean }>({ level: null, charging: false })
  useEffect(() => {
    const read = async () => { try { const [l, s] = await Promise.all([Battery.getBatteryLevelAsync(), Battery.getBatteryStateAsync()]); set({ level: l >= 0 ? Math.round(l * 100) : null, charging: s === Battery.BatteryState.CHARGING || s === Battery.BatteryState.FULL }) } catch { /* Not every phone tells. */ } }
    read(); const k = setInterval(read, 60000); return () => clearInterval(k)
  }, [])
  return b
}
/**
 * Sends the truck position by itself every 15 seconds, only while a route is running, so the driver never touches the phone for it.
 * The screen stays on because the phone may stop GPS when it sleeps. slow: once a minute, to save a low battery.
 */
export function useGps(active: boolean, target: Point | null, first: Point | null, battery: number | null, slow: boolean) {
  const [at, setAt] = useState<Point | null>(null), [state, setState] = useState<GpsState>('off'), [seenAt, setSeenAt] = useState<number | null>(null), [good, setGood] = useState<number | null>(null), [demo, setDemoOn] = useState(false), [round, setRound] = useState(0)
  const goal = useRef(target); goal.current = target
  const from = useRef(first); from.current = first
  const power = useRef(battery); power.current = battery
  const last = useRef<{ p: Point; time: number; acc: number | null } | null>(null)
  const every = slow ? 60000 : EVERY

  useEffect(() => { if (isLocal) AsyncStorage.getItem('cf.demo').then((v) => setDemoOn(v === '1')) }, [])
  useEffect(() => {
    if (!active) { setState('off'); setAt(null); last.current = null; return }
    let sub: Location.LocationSubscription | null = null, gone = false, asking = false, allowed = demo
    const begun = Date.now()
    const seen = (p: Point, acc: number | null) => { last.current = { p, time: Date.now(), acc }; setAt(p); setSeenAt(Date.now()); setGood(acc); setState('on') }
    // An old position is not sent: residents see "paused" instead of a wrong place.
    const send = async () => {
      const age = Date.now() - (last.current?.time ?? begun)
      // A parked truck may get no new position from the phone, so ask for one.
      if (!demo && allowed && !asking && age > EVERY) {
        asking = true
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }).then(({ coords }) => { if (!gone) seen({ lat: coords.latitude, lng: coords.longitude }, coords.accuracy) }).catch(() => {}).finally(() => { asking = false })
      }
      if (allowed && age > every + 45000) setState('lost')
      const l = last.current
      if (!l || age > every + 45000) return
      try { const { error } = await db.rpc('push_location', { p_lat: l.p.lat, p_lng: l.p.lng, p_accuracy: l.acc, p_battery: power.current }); if (error) throw error } catch { /* No signal: the next position replaces this one. */ }
    }
    activateKeepAwakeAsync('route').catch(() => {})
    if (demo) {
      const step = () => {
        const g = goal.current, p = last.current?.p ?? (from.current && { lat: from.current.lat + 0.003, lng: from.current.lng + 0.002 })
        if (!g || !p) return
        const d = Math.hypot(g.lat - p.lat, g.lng - p.lng), k = d < 0.0006 ? 1 : 0.0006 / d
        seen({ lat: p.lat + (g.lat - p.lat) * k, lng: p.lng + (g.lng - p.lng) * k }, 5); send()
      }
      step(); const tick = setInterval(step, 3000)
      return () => { clearInterval(tick); deactivateKeepAwake('route').catch(() => {}) }
    }
    setState((s) => (s === 'on' ? s : 'wait'))
    ;(async () => {
      try {
        if (!(await Location.requestForegroundPermissionsAsync()).granted) { if (!gone) setState('denied'); return }
        allowed = true
        const s = await Location.watchPositionAsync({ accuracy: Location.Accuracy.High, timeInterval: EVERY, distanceInterval: 0 }, ({ coords }) => { const fresh = !last.current; seen({ lat: coords.latitude, lng: coords.longitude }, coords.accuracy); if (fresh) send() })
        if (gone) s.remove(); else sub = s
      } catch { if (!gone) setState('denied') }
    })()
    const tick = setInterval(send, every)
    return () => { gone = true; clearInterval(tick); sub?.remove(); deactivateKeepAwake('route').catch(() => {}) }
  }, [active, demo, every, round])
  const setDemo = (v: boolean) => { last.current = null; setDemoOn(v); AsyncStorage.setItem('cf.demo', v ? '1' : '0') }
  const retry = useCallback(() => setRound((n) => n + 1), [])
  return { at, state, seenAt, good, demo, setDemo, retry }
}
/** Asks the phone for permission before the shift starts. */
export const askGps = async () => { try { return (await Location.requestForegroundPermissionsAsync()).granted } catch { return false } }

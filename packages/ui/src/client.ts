import 'react-native-url-polyfill/auto'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { isOffline, LOCAL_ANON_KEY, makeClient } from '@cleenfleet/shared'
import Constants from 'expo-constants'
import { useCallback, useEffect, useRef, useState } from 'react'
import { AppState, Platform } from 'react-native'

// Without a .env file the apps look for supabase/local on the computer that runs Expo.
const host = Platform.OS === 'web' ? (typeof location === 'undefined' ? 'localhost' : location.hostname) : Constants.expoConfig?.hostUri?.split(':')[0] ?? '10.0.2.2'
const url = process.env.EXPO_PUBLIC_SUPABASE_URL
export const isLocal = !url, localUrl = `http://${host}:54321`
export const db = makeClient(url || localUrl, process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || LOCAL_ANON_KEY, AsyncStorage)

export interface Watch { table: string; filter?: string }
/** Loads data, saves a copy for when the signal drops, and reloads when a watched table changes. */
export function useLive<T>(key: string, load: () => Promise<T>, watch: Watch[] = [], every = 30000) {
  const [data, setData] = useState<T | null>(null), [offline, setOffline] = useState(false), [at, setAt] = useState<number | null>(null), [error, setError] = useState<string | null>(null)
  const fn = useRef(load); fn.current = load
  const live = useRef(true)
  const reload = useCallback(async () => {
    try {
      const d = await fn.current()
      if (!live.current) return
      setData(d); setOffline(false); setError(null); setAt(Date.now())
      AsyncStorage.setItem(`cf.data.${key}`, JSON.stringify({ d, at: Date.now() }))
    } catch (e) { if (live.current) { setOffline(isOffline(e)); setError((e as Error).message) } }
  }, [key])
  const watched = JSON.stringify(watch)
  useEffect(() => {
    live.current = true
    AsyncStorage.getItem(`cf.data.${key}`).then((s) => { if (s && live.current) { const x = JSON.parse(s); setData((p) => p ?? x.d); setAt((p) => p ?? x.at) } })
    reload()
    const tick = setInterval(reload, every)
    const app = AppState.addEventListener('change', (s) => s === 'active' && reload())
    const list: Watch[] = JSON.parse(watched)
    let ch = list.length ? db.channel(`${key}-${Math.random().toString(36).slice(2)}`) : null
    if (ch) { for (const w of list) ch = ch.on('postgres_changes', { event: '*', schema: 'public', table: w.table, ...(w.filter && { filter: w.filter }) }, reload); ch.subscribe() }
    return () => { live.current = false; clearInterval(tick); app.remove(); if (ch) db.removeChannel(ch) }
  }, [key, reload, watched, every])
  return { data, offline, at, error, reload }
}
export async function signOut() {
  await db.auth.signOut({ scope: 'local' })
  const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith('cf.data.') || k === 'cf.queue')
  await AsyncStorage.multiRemove(keys)
}
// While a password is being replaced the person is signed in, but should stay on the sign-in pages.
let held = false, wake = () => {}
export const holdSession = (v: boolean) => { held = v; wake() }
/** undefined while checking, null when signed out. */
export function useSession() {
  const [id, setId] = useState<string | null | undefined>(undefined), [, again] = useState(0)
  useEffect(() => {
    wake = () => again((n) => n + 1)
    db.auth.getSession().then(({ data }) => setId(data.session?.user.id ?? null))
    const { data } = db.auth.onAuthStateChange((_e, s) => setId(s?.user.id ?? null))
    return () => data.subscription.unsubscribe()
  }, [])
  return held && id ? null : id
}

'use client'
import { LOCAL_ANON_KEY, makeClient, type Store } from '@cleenfleet/shared'
import { useCallback, useEffect, useRef, useState } from 'react'

export const isLocal = !process.env.NEXT_PUBLIC_SUPABASE_URL, localUrl = 'http://localhost:54321'
// "Keep me signed in" decides whether the session outlives the browser window.
const box = () => (localStorage.getItem('cf.keep') === '0' ? sessionStorage : localStorage)
const store: Store | undefined = typeof window === 'undefined' ? undefined : { getItem: async (k) => box().getItem(k), setItem: async (k, v) => box().setItem(k, v), removeItem: async (k) => { localStorage.removeItem(k); sessionStorage.removeItem(k) } }
export const db = makeClient(process.env.NEXT_PUBLIC_SUPABASE_URL || localUrl, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || LOCAL_ANON_KEY, store)
export const keepSignedIn = (yes: boolean) => localStorage.setItem('cf.keep', yes ? '1' : '0')

/** Loads data, then again when one of the tables changes, and every 20 seconds in case a message was lost. */
export function useLive<T>(key: string, load: () => Promise<T>, tables: string[] = []) {
  const [data, setData] = useState<T | null>(null), [error, setError] = useState('')
  const fn = useRef(load); fn.current = load
  const reload = useCallback(async () => { try { setData(await fn.current()); setError('') } catch (e) { setError((e as Error).message) } }, [])
  const list = tables.join()
  useEffect(() => {
    let on = true, wait: ReturnType<typeof setTimeout> | undefined
    const run = async () => { try { const d = await fn.current(); if (on) { setData(d); setError('') } } catch (e) { if (on) setError((e as Error).message) } }
    run()
    const tick = setInterval(run, 20000), soon = () => { clearTimeout(wait); wait = setTimeout(run, 250) }
    let ch = db.channel(`${key}-${Math.random().toString(36).slice(2)}`)
    for (const table of list.split(',').filter(Boolean)) ch = ch.on('postgres_changes', { event: '*', schema: 'public', table }, soon)
    if (list) ch.subscribe()
    return () => { on = false; clearInterval(tick); clearTimeout(wait); db.removeChannel(ch) }
  }, [key, list])
  return { data, error, reload }
}
/** Photos are private, so every view asks for a link that ends after an hour. */
export function usePhoto(path?: string | null) {
  const [url, set] = useState<string | null>(null)
  useEffect(() => {
    let on = true; set(null)
    if (path?.startsWith('demo:')) set(`/demo-${path.slice(5)}.webp`)
    else if (path) db.storage.from('report-photos').createSignedUrl(path, 3600).then(({ data }) => { if (on) set(data?.signedUrl ?? null) })
    return () => { on = false }
  }, [path])
  return url
}
/** Accounts are made on the server, because only it holds the service key. */
export async function people(body: Record<string, string>) {
  const { data } = await db.auth.getSession(), r = await fetch('/api/people', { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${data.session?.access_token}` }, body: JSON.stringify(body) })
  const out = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(out.error ?? 'That did not work. Try again.')
}

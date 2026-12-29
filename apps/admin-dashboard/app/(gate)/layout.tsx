'use client'
import { Leaf, ShieldCheck } from 'lucide-react'
import { usePathname } from 'next/navigation'
import { useEffect, useState, type ReactNode } from 'react'
import { db } from '@/lib/db'

const ART: Record<string, string> = { '/forgot': '/ob-track.webp', '/reset': '/ob-bins.webp' }
/** The green panel beside every sign-in page. Its numbers are public ones, counted live. */
export default function Gate({ children }: { children: ReactNode }) {
  const path = usePathname(), [n, set] = useState<(number | null)[]>([null, null, null])
  useEffect(() => { Promise.all((['councils', 'routes', 'route_stops'] as const).map(async (t) => (await db.from(t).select('id')).data?.length ?? null)).then(set).catch(() => {}) }, [])
  return (
    <main className="gate">
      <aside><div className="brand"><span className="logo"><img src="/logo.png" alt="" /></span><b>CleenFleet</b></div><img className="art" src={ART[path] ?? '/truck-photo.webp'} alt="" />
        <span className="pill"><ShieldCheck />COUNCIL ADMIN CONSOLE</span><h2>Run every route.<br />Resolve every report.</h2><p>Monitor trucks live, assign drivers, and follow up on missed collections across every ward — from one dashboard.</p>
        <div className="glass">{['councils', 'collection routes', 'streets covered'].map((t, i) => <span key={t}><b>{n[i] ?? '–'}</b>{t}</span>)}</div><span className="tagline"><Leaf />Track the Truck. Keep Sri Lanka Clean.</span></aside>
      <section>{children}<small>© 2026 CleenFleet Admin</small></section>
    </main>
  )
}

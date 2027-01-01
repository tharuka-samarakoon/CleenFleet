'use client'
import { CalendarDays, ChartColumn, CircleCheck, ClipboardList, LayoutDashboard, LogOut, Map, MessageCircle, RotateCcw, Settings, ShieldCheck, TriangleAlert, Truck, Users, type LucideIcon } from 'lucide-react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import type { ReactNode } from 'react'
import { db } from '@/lib/db'
import { DeskGate, useDesk } from '@/lib/desk'
import { TITLE } from '@/lib/types'
import { Face } from '@/lib/ui'

const NAV: [string, [string, string, LucideIcon, string?][]][] = [
  ['Operations', [['/', 'Fleet overview', LayoutDashboard], ['/fleet', 'Fleet monitoring', Map], ['/alerts', 'Live alerts', TriangleAlert]]],
  ['Fleet & crew', [['/trucks', 'Trucks', Truck], ['/drivers', 'Drivers', Users], ['/checks', 'Driver verification', ShieldCheck], ['/assignments', 'Assignments', ClipboardList, '/routes'], ['/schedules', 'Schedules', CalendarDays]]],
  ['Residents', [['/complaints', 'Complaints & hotspots', MessageCircle], ['/followups', 'Follow-ups', RotateCcw]]],
  ['Records', [['/dropoffs', 'Drop-offs', CircleCheck], ['/reports', 'Reports', ChartColumn], ['/settings', 'Settings', Settings]]],
]
export default function Desk({ children }: { children: ReactNode }) { return <DeskGate><Shell>{children}</Shell></DeskGate> }
function Shell({ children }: { children: ReactNode }) {
  const router = useRouter()
  const path = usePathname(), { me, alerts, reports } = useDesk(), count: Record<string, number> = { '/alerts': alerts.length, '/followups': reports.filter((r) => r.status === 'open' && r.type === 'missed').length }
  return (
    <div className="site">
      <nav className="side" aria-label="Main">
        <div className="brand"><span className="logo"><img src="/logo.png" alt="" /></span><span><b>CleenFleet</b><small>Council workspace</small></span></div>
        <select className="mobile-nav" aria-label="Council page"
          value={NAV.flatMap(([, links]) => links).find(([href, , , also]) => href === '/' ? path === '/' : path.startsWith(href) || (also && path.startsWith(also)))?.[0] ?? ''}
          onChange={(event) => router.push(event.target.value)}>
          {NAV.map(([group, links]) => <optgroup key={group} label={group}>
            {links.map(([href, name]) => <option key={href} value={href}>{name}{count[href] ? ` (${count[href]})` : ''}</option>)}
          </optgroup>)}
        </select>
        {NAV.map(([group, links]) => [<span key={group} className="cap">{group}</span>, ...links.map(([href, name, I, also]) => <Link key={href} href={href} aria-current={(href === '/' ? path === '/' : path.startsWith(href) || (also && path.startsWith(also))) ? 'page' : undefined}><I />{name}{count[href] > 0 && <span className="count">{count[href]}</span>}</Link>)])}
        <div className="who row"><Face name={me.full_name} photo={me.avatar_path} size="" /><span className="grow"><b>{me.full_name}</b><small>{TITLE[me.title ?? 'admin'][0]}</small></span><button aria-label="Log out" onClick={() => db.auth.signOut({ scope: 'local' })}><LogOut /></button></div>
      </nav>
      <main>{children}</main>
    </div>
  )
}

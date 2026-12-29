'use client'
import { must } from '@cleenfleet/shared'
import type { Council, Handover, Notice, Profile, Role } from '@cleenfleet/types'
import { useRouter } from 'next/navigation'
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { db, useLive } from './db'
import { alertsOf, type Alert, type Fleet, type Report } from './types'
import { Loading } from './ui'

interface Desk { me: Profile; email: string; council: Council; fleet: Fleet[]; reports: Report[]; handovers: Handover[]; notices: Notice[]; alerts: Alert[]; wards: string[]; wardOf: (route: string | null) => string; canEdit: boolean; isBoss: boolean; reload: () => Promise<void> }
const Ctx = createContext<Desk>(null as never)
export const useDesk = () => useContext(Ctx)

/** Lets council staff in and keeps the fleet, open reports and alerts fresh for every page. */
export function DeskGate({ children }: { children: ReactNode }) {
  const router = useRouter(), [who, setWho] = useState<{ me: Profile; email: string } | null>(null), [error, setError] = useState('')
  useEffect(() => {
    const check = async () => {
      const { data } = await db.auth.getSession()
      if (!data.session) return router.replace('/login')
      try {
        const me = await must<Profile>(db.from('profiles').select('*').eq('id', data.session.user.id).single())
        if (me.role !== ('admin' satisfies Role)) { await db.auth.signOut({ scope: 'local' }); return }
        setWho({ me, email: data.session.user.email ?? '' })
      } catch (e) { setError((e as Error).message) }
    }
    check()
    const { data } = db.auth.onAuthStateChange((e) => { if (e === 'SIGNED_OUT') { setWho(null); router.replace('/login') } })
    return () => data.subscription.unsubscribe()
  }, [router])
  return who ? <Loaded {...who}>{children}</Loaded> : <Loading error={error} />
}
function Loaded({ me, email, children }: Pick<Desk, 'me' | 'email'> & { children: ReactNode }) {
  const { data, error, reload } = useLive('desk', async () => {
    const [council, fleet, reports, handovers, notices] = await Promise.all([
      must<Council>(db.from('councils').select('*').eq('id', me.council_id!).single()), must<Fleet[]>(db.rpc('fleet_today')), must<Report[]>(db.from('complaints').select('*').in('status', ['open', 'assigned']).order('due_at')),
      must<Handover[]>(db.from('handovers').select('*').eq('status', 'waiting')), must<Notice[]>(db.from('notifications').select('*').eq('user_id', me.id).order('created_at', { ascending: false }).limit(30))])
    return { council, fleet, reports, handovers, notices }
  }, ['trips', 'truck_locations', 'pickup_logs', 'complaints', 'handovers', 'notifications'])
  const value = useMemo<Desk | null>(() => data && {
    me, email, ...data, reload, alerts: alertsOf(data.fleet, data.reports, data.handovers, data.notices, data.council), wards: [...new Set(data.fleet.map((f) => f.ward).filter(Boolean))].sort(),
    wardOf: (id) => data.fleet.find((f) => f.route_id === id)?.ward ?? '', canEdit: me.title !== 'viewer', isBoss: (me.title ?? 'admin') === 'admin',
  }, [data, me, email, reload])
  return value ? <Ctx.Provider value={value}>{children}</Ctx.Provider> : <Loading error={error} />
}

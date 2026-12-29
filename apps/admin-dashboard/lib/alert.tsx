'use client'
import { must } from '@cleenfleet/shared'
import { CalendarPlus, KeyRound, Map, Phone, Users } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { db, people } from './db'
import { useDesk } from './desk'
import type { Alert } from './types'
import { Btn, done, Field, FormDialog, toast, useAct } from './ui'

export function PasswordDialog({ code, close, after }: { code: string; close: () => void; after?: () => Promise<unknown> }) {
  return <FormDialog title={`New password for ${code}`} text="Tell the driver in person or by phone. They can change it in the app." ok="Set password" close={close} save={async (f) => { await people({ action: 'password', code, password: f.password }); await after?.(); toast('Password changed', `${code} can log in with it now`) }}><Field label="New password" icon={KeyRound} name="password" minLength={8} required autoComplete="off" /></FormDialog>
}
/** The one useful thing to do about an alert. */
export function AlertAction({ a, small = true }: { a: Alert; small?: boolean }) {
  const router = useRouter(), { reload, canEdit } = useDesk(), [busy, act] = useAct(), [ask, setAsk] = useState(false), f = a.route, p = { small }
  const call = f?.phone ? <Btn {...p} kind="plain" icon={Phone} href={`tel:${f.phone.replace(/\s/g, '')}`}>Call driver</Btn> : null
  const hand = () => act('hand', async () => { const id = await must<string>(db.rpc('ask_handover', { p_reason: 'Truck stopped sending', p_route: f!.route_id })); await reload(); router.push(`/alerts/${id}`) })
  switch (a.kind) {
    case 'handover': return <Btn {...p} href={`/alerts/${a.handover!.id}`}>Review handover</Btn>
    case 'signal': return <span className="row" style={{ gap: 8 }}>{call}{canEdit && <Btn {...p} icon={small ? undefined : Users} busy={busy === 'hand'} onClick={hand}>Start handover</Btn>}</span>
    case 'delay': return <Btn {...p} kind="plain" icon={Map} href={`/fleet?route=${f!.route_id}`}>View on map</Btn>
    case 'driver': return <Btn {...p} href={`/assignments?route=${f!.route_id}`}>Assign {f!.code}</Btn>
    case 'sla': return <Btn {...p} icon={a.report!.status === 'open' ? CalendarPlus : undefined} href={a.report!.status === 'open' ? `/followups/${a.report!.id}` : `/complaints/${a.report!.id}`}>{a.report!.status === 'open' ? 'Schedule' : 'Review'}</Btn>
    case 'password': return !canEdit ? null : <><Btn {...p} kind="plain" icon={KeyRound} onClick={() => setAsk(true)}>Set password</Btn>{ask && <PasswordDialog code={a.notice!.data.driver} close={() => setAsk(false)} after={async () => { await done(db.from('notifications').update({ read_at: new Date().toISOString() }).eq('id', a.notice!.id)); await reload() }} />}</>
    default: return call
  }
}

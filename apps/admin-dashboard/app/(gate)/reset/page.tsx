'use client'
import { Check, Circle, CircleCheck, Lock } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useState, type FormEvent } from 'react'
import { db } from '@/lib/db'
import { Btn, Dot, Field, toast, useAct } from '@/lib/ui'

/** The emailed link carries the address and a one-time code after the #, which browsers do not send to any server. */
export default function Reset() {
  const router = useRouter(), [busy, act] = useAct(), [link, setLink] = useState<{ email: string; token: string } | null>(null), [a, setA] = useState(''), [b, setB] = useState(''), [bad, setBad] = useState(false), [used, setUsed] = useState(false)
  useEffect(() => { const q = new URLSearchParams(location.hash.slice(1)), email = q.get('email'), token = q.get('token'); if (email && token) setLink({ email, token }); else setBad(true); history.replaceState(null, '', '/reset') }, [])
  const rules: [string, boolean][] = [['At least 12 characters', a.length >= 12], ['Upper and lower case letters', /[a-z]/.test(a) && /[A-Z]/.test(a)], ['At least 1 number and 1 symbol', /\d/.test(a) && /[^\w\s]|_/.test(a)], [a && a === b ? 'Both passwords match' : 'Both passwords match — not yet', Boolean(a) && a === b]]
  const submit = (e: FormEvent) => { e.preventDefault(); act('save', async () => {
    if (!used) { const { error } = await db.auth.verifyOtp({ email: link!.email, token: link!.token, type: 'recovery' }); if (error) return setBad(true); setUsed(true) }
    const { error } = await db.auth.updateUser({ password: a }); if (error) throw error
    toast('Password updated', 'You are signed in'); router.replace('/')
  }) }
  if (bad) return <div className="signin"><Dot icon={Lock} size="big" tone="red" /><h1>This link no longer works</h1><p>Reset links expire and can be used only once.</p><Btn href="/forgot">Send a new link</Btn></div>
  return (
    <form className="signin" onSubmit={submit}><Dot icon={Lock} size="big" /><h1>Set a new password</h1><p>Admin accounts need a stronger password than the mobile apps.</p>
      <Field label="New password" icon={Lock} secret autoComplete="new-password" value={a} onChange={(e) => setA(e.target.value)} /><Field label="Confirm new password" icon={Lock} secret autoComplete="new-password" value={b} onChange={(e) => setB(e.target.value)} />
      <ul className="rules">{rules.map(([t, ok]) => <li key={t} className={ok ? 'ok' : ''}>{ok ? <CircleCheck /> : <Circle />}{t}</li>)}</ul>
      <Btn type="submit" busy={busy === 'save'} disabled={!link || rules.some((r) => !r[1])} after={Check}>Update password & sign in</Btn></form>
  )
}

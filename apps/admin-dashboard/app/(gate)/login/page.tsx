'use client'
import { isOffline } from '@cleenfleet/shared'
import { ArrowRight, Lock, Mail, ShieldCheck } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { db, keepSignedIn } from '@/lib/db'
import { Btn, Field } from '@/lib/ui'

export default function Login() {
  const router = useRouter(), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget); setBusy(true); setErr(''); keepSignedIn(f.has('keep'))
    const { data, error } = await db.auth.signInWithPassword({ email: String(f.get('email')).trim(), password: String(f.get('password')) })
    if (!error) {
      const { data: me } = await db.from('profiles').select('role').eq('id', data.user.id).single()
      if (me?.role === 'admin') return router.replace('/')
      await db.auth.signOut({ scope: 'local' }); setErr(me ? 'This account is for a phone app, not the council website.' : 'No connection. Try again.'); return setBusy(false)
    }
    setErr(isOffline(error) ? 'No connection. Try again.' : 'Wrong email or password.'); setBusy(false)
  }
  return (
    <form className="signin" onSubmit={submit}><h1>Sign in to Admin Console</h1><p>Use your council email address and password.</p>
      <Field label="Work email" icon={Mail} name="email" type="email" autoComplete="username" required /><Field label="Password" icon={Lock} name="password" secret autoComplete="current-password" required />
      <div className="row between"><label className="check"><input type="checkbox" name="keep" defaultChecked />Keep me signed in</label><Link className="under-link" href="/forgot">Forgot password?</Link></div>
      {err && <p className="error" role="alert">{err}</p>}
      <Btn type="submit" busy={busy} after={ArrowRight}>Sign in</Btn>
      <div className="note"><ShieldCheck /><span>Authorised council staff only. What you can change depends on your role.</span></div><small style={{ textAlign: 'center' }}>Need access? Contact your council admin.</small></form>
  )
}

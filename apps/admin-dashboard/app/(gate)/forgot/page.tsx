'use client'
import { ArrowLeft, Clock, KeyRound, Mail, MailCheck, Send } from 'lucide-react'
import Link from 'next/link'
import { useState, type FormEvent } from 'react'
import { db, isLocal, localUrl } from '@/lib/db'
import { Btn, Dot, Field, useAct } from '@/lib/ui'

export default function Forgot() {
  const [busy, act] = useAct(), [sent, setSent] = useState(''), [demo, setDemo] = useState('')
  const submit = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const email = String(new FormData(e.currentTarget).get('email')).trim(); act('send', async () => {
    const { error } = await db.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/reset` }); if (error) throw error
    setSent(email)
    // The demo sends no mail, so it shows the link the mail would contain.
    if (isLocal) { const code = await (await fetch(`${localUrl}/dev/mail?kind=recovery&email=${encodeURIComponent(email)}`)).text(); if (code) setDemo(`/reset#email=${encodeURIComponent(email)}&token=${code}`) }
  }) }
  return (
    <form className="signin" onSubmit={submit}><Link className="go" href="/login"><ArrowLeft />Back to sign in</Link><Dot icon={sent ? MailCheck : KeyRound} size="big" />
      {sent ? <><h1>Check your email</h1><p>If {sent} has an account, a link to set a new password is on its way.</p>{demo && <Btn kind="line" href={demo}>Demo: open the emailed link</Btn>}<Btn kind="plain" onClick={() => { setSent(''); setDemo('') }}>Use another email</Btn></>
        : <><h1>Reset your password</h1><p>Enter your council email and we’ll send you a secure link to set a new password.</p><Field label="Work email" icon={Mail} name="email" type="email" autoComplete="username" required /><Btn type="submit" busy={busy === 'send'} after={Send}>Send reset link</Btn></>}
      <div className="note"><Clock /><span>For security, a reset link expires and can be used only once.</span></div></form>
  )
}

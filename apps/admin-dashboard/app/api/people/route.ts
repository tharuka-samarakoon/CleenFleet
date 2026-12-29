import { driverEmail, LOCAL_ANON_KEY } from '@cleenfleet/shared'
import { createClient } from '@supabase/supabase-js'

// Accepted only by supabase/local on this computer. Real projects set SUPABASE_SERVICE_ROLE_KEY, which never reaches the browser.
const LOCAL_SERVICE_KEY = process.env.LOCAL_SERVICE_KEY
const no = (error: string, status = 400) => Response.json({ error }, { status })

/** Adds a driver or a staff login, or gives a driver a new password. Only for the caller's own council. */
export async function POST(req: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY || (url ? '' : LOCAL_SERVICE_KEY), token = req.headers.get('authorization')?.replace(/^Bearer /, '')
  if (!key) return no('SUPABASE_SERVICE_ROLE_KEY is not set on the server.', 500)
  if (!token) return no('Sign in first.', 401)
  const at = url || 'http://localhost:54321', opts = { auth: { persistSession: false, autoRefreshToken: false } }
  const asCaller = createClient(at, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || LOCAL_ANON_KEY, { ...opts, global: { headers: { Authorization: `Bearer ${token}` } } })
  const { data: user } = await asCaller.auth.getUser(token)
  if (!user.user) return no('Sign in first.', 401)
  const { data: me } = await asCaller.from('profiles').select('role,council_id,title').eq('id', user.user.id).single(), title = me?.title ?? 'admin'
  if (me?.role !== 'admin' || title === 'viewer') return no('Your account cannot change this.', 403)

  const b = await req.json().catch(() => ({})), text = (k: string) => String(b[k] ?? '').trim(), password = String(b.password ?? ''), admin = createClient(at, key, opts).auth.admin
  if (b.action === 'password') {
    if (password.length < 8) return no('Use 8 or more characters for the password.')
    // Read as the caller, so a driver of another council is not found.
    const { data: d } = await asCaller.from('drivers').select('id').eq('code', text('code')).eq('council_id', me.council_id).maybeSingle()
    if (!d) return no('No driver has that ID.', 404)
    const { error } = await admin.updateUserById(d.id, { password })
    return error ? no(error.message) : Response.json({ ok: true })
  }
  const name = text('name').slice(0, 80)
  if (!name) return no('Enter a name.')
  if (b.action === 'staff') {
    const role = text('title'), email = text('email').toLowerCase()
    if (title !== 'admin') return no('Only a council admin can add staff.', 403)
    if (!['admin', 'supervisor', 'dispatcher', 'viewer'].includes(role)) return no('Choose a role.')
    if (!/^\S+@\S+\.\S+$/.test(email)) return no('Check the email address.')
    if (password.length < 12) return no('Use 12 or more characters for staff passwords.')
    const { error } = await admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: name }, app_metadata: { role: 'admin', council_id: me.council_id, title: role } })
    return error ? no(/already/i.test(error.message) ? 'That email is already used.' : error.message) : Response.json({ ok: true })
  }
  if (b.action !== 'driver') return no('Choose what to do.')
  const code = text('code').toUpperCase()
  if (!/^[A-Z0-9-]{3,12}$/.test(code)) return no('Use letters, numbers and dashes for the driver ID.')
  if (password.length < 8) return no('Use 8 or more characters for the password.')
  const { error } = await admin.createUser({ email: driverEmail(code), password, email_confirm: true, user_metadata: { full_name: name, phone: text('phone') || null }, app_metadata: { role: 'driver', council_id: me.council_id, code } })
  return error ? no(/already/i.test(error.message) ? 'That driver ID is already used.' : error.message) : Response.json({ ok: true })
}

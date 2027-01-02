// A small local stand-in for Supabase, for laptops that cannot run Docker.
// It runs the real migrations on real PostgreSQL + PostGIS (PGlite), so row level security is the same as in the cloud.
// It answers only the parts of the API that CleenFleet uses. For development only: never put it on the internet.
import { createServer } from 'node:http'
import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { networkInterfaces } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PGlite } from '@electric-sql/pglite'
import { postgis } from '@electric-sql/pglite-postgis'
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto'
import { WebSocketServer } from 'ws'

const here = dirname(fileURLToPath(import.meta.url))
import { secret as SECRET, password } from './config.mjs'
const b64 = (x) => Buffer.from(typeof x === 'string' ? x : JSON.stringify(x)).toString('base64url')
const mac = (s) => createHmac('sha256', SECRET).update(s).digest('base64url')
export function sign(claims) { const s = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64(claims)}`; return `${s}.${mac(s)}` }
function verify(token) {
  if (token === 'local-anonymous') return { role: 'anon' }
  const [h, p, s] = String(token || '').split('.')
  if (!s) return null
  const want = Buffer.from(mac(`${h}.${p}`)), got = Buffer.from(s)
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null
  const c = JSON.parse(Buffer.from(p, 'base64url'))
  return c.exp && c.exp < Date.now() / 1000 ? null : c
}
// Fixed keys that only this local server accepts.
export const ANON_KEY = sign({ role: 'anon', iss: 'cleenfleet-local' })
export const SERVICE_KEY = sign({ role: 'service_role', iss: 'cleenfleet-local' })

class Fail extends Error { constructor(status, message, code) { super(message); this.status = status; this.code = code } }
const id = (s) => { if (!/^[a-z_][a-z0-9_]*$/.test(s)) throw new Fail(400, `Bad name: ${s}`); return `"${s}"` }

export async function start({ dir = join(here, '.data'), port = 54321, seed = true, quiet = false } = {}) {
  const fresh = dir === null || !existsSync(join(dir, 'pg'))
  if (dir) mkdirSync(join(dir, 'files'), { recursive: true })
  const read = (...p) => readFileSync(join(here, ...p), 'utf8'), names = readdirSync(join(here, '..', 'migrations')).sort()
  const base = read('bootstrap.sql') + '\ncreate extension if not exists postgis with schema extensions;'
  // Building PostGIS from nothing is slow, so finished databases are kept as snapshots, named by the SQL that made them.
  const snap = (sql) => join(here, '.data', `snapshot-${createHash('sha1').update(sql).digest('hex').slice(0, 12)}.tar`)
  const rules = names.map((f) => read('..', 'migrations', f)).join('\n') + (seed ? read('..', 'seed.sql').replaceAll('__LOCAL_PASSWORD__', password) : '')
  const open = async (from) => { const d = await PGlite.create({ dataDir: dir ? join(dir, 'pg') : undefined, extensions: { postgis, pgcrypto }, parsers: { 1082: (v) => v }, ...(from && { loadDataDir: new Blob([readFileSync(from)]) }) }); await d.exec('set search_path = public, extensions'); return d }
  const keep = async (d, f) => { mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, Buffer.from(await (await d.dumpDataDir('none')).arrayBuffer())) }
  const full = snap(base + rules), start0 = snap(base)
  let db
  if (!fresh) {
    db = await open()
    // Upgrade pre-feedback demos in place, keeping reports and credentials.
    const column = await db.query("select 1 from information_schema.columns where table_schema='public' and table_name='complaints' and column_name='crew_driver_id'")
    if (!column.rows.length) await db.transaction(tx => tx.exec(read('..', 'migrations', '20270101000005_feedback.sql')))
    const workflow = await db.query("select 1 from information_schema.columns where table_schema='public' and table_name='complaints' and column_name='pickup_stop_id'")
    if (!workflow.rows.length) await db.transaction(tx => tx.exec(read('..', 'migrations', '20270102000006_pickup_workflow.sql')))
    const options = await db.query("select to_regprocedure('public.report_options()') as fn")
    if (!options.rows[0].fn) await db.transaction(tx => tx.exec(read('..', 'migrations', '20270102000007_report_options.sql')))
  }
  else if (dir && existsSync(full)) db = await open(full)
  else {
    if (!existsSync(start0)) { const d = await PGlite.create({ extensions: { postgis, pgcrypto } }); await d.exec(base); await keep(d, start0); await d.close() }
    db = await open(start0)
    for (const f of names) await db.exec(read('..', 'migrations', f))
    if (seed) await db.exec(read('..', 'seed.sql').replaceAll('__LOCAL_PASSWORD__', password))
    await db.exec(`create function private.local_change() returns trigger language plpgsql security definer as $$ begin perform pg_notify('changes', json_build_object('table', tg_table_name, 'type', tg_op, 'row', to_jsonb(new) - 'geog' - 'note')::text); return null; end $$;`)
    for (const { t } of (await db.query("select tablename t from pg_publication_tables where pubname = 'supabase_realtime'")).rows)
      await db.exec(`create trigger zz_local_change after insert or update on public.${id(t)} for each row execute function private.local_change()`)
    if (dir) await keep(db, full) // Tests need new, date-relative seed records on every run.
  }

  /** Runs one request as the person who sent it, so the database policies decide what they see. */
  const as = (claims, fn) => db.transaction(async (tx) => {
    const role = ['authenticated', 'service_role'].includes(claims?.role) ? claims.role : 'anon'
    await tx.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify(claims || {})])
    await tx.exec(`set local role ${role}`)
    return fn(tx)
  })

  const files = new Map() // Used when there is no folder on disk, as in tests.
  const file = (p) => join(dir, 'files', p.replace(/[^a-zA-Z0-9.-]/g, '_'))

  // --- Auth ---
  const userJson = (u) => ({ id: u.id, aud: 'authenticated', role: 'authenticated', email: u.email, email_confirmed_at: u.email_confirmed_at, app_metadata: u.raw_app_meta_data, user_metadata: u.raw_user_meta_data, created_at: u.created_at, updated_at: u.updated_at, identities: [] })
  async function session(u) {
    const refresh = randomBytes(16).toString('hex'), exp = Math.floor(Date.now() / 1000) + 3600
    await db.query('insert into auth.refresh_tokens values ($1,$2)', [refresh, u.id])
    return { access_token: sign({ sub: u.id, role: 'authenticated', aud: 'authenticated', email: u.email, exp, app_metadata: u.raw_app_meta_data }), token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: refresh, user: userJson(u) }
  }
  // Codes that a real project would send by email. They are shown on this computer instead: see /dev/mail.
  const codes = new Map()
  const mail = (kind, email) => { const code = String(randomInt(100000, 1000000)); codes.set(`${kind}:${email}`, { code, until: Date.now() + 3600e3 }); if (!quiet) console.log(`[mail] ${email} – ${kind} code ${code}`) }
  const clean = (e) => String(e || '').trim().toLowerCase()
  async function addUser({ email, password, user = {}, app = {}, ready = true }) {
    email = String(email || '').trim().toLowerCase()
    if (!/^\S+@\S+\.\S+$/.test(email)) throw new Fail(400, 'Unable to validate email address: invalid format', 'validation_failed')
    if (String(password || '').length < 8) throw new Fail(422, 'Password should be at least 8 characters.', 'weak_password')
    // An address that was never confirmed can sign up again.
    if (!ready) await db.query('delete from auth.users where email = $1 and email_confirmed_at is null', [email])
    if ((await db.query('select 1 from auth.users where email = $1', [email])).rows.length) throw new Fail(422, 'User already registered', 'user_already_exists')
    return (await db.query(`insert into auth.users (aud, role, email, encrypted_password, email_confirmed_at, raw_user_meta_data, raw_app_meta_data) values ('authenticated','authenticated',$1,extensions.crypt($2, extensions.gen_salt('bf')),case when $5 then now() end,$3,$4) returning *`, [email, password, JSON.stringify(user), JSON.stringify({ provider: 'email', ...app }), ready])).rows[0]
  }
  async function auth(req, path, url, body, claims) {
    if (path === 'token' && url.searchParams.get('grant_type') === 'password') {
      const u = (await db.query('select * from auth.users where email = $1 and encrypted_password = extensions.crypt($2, encrypted_password)', [String(body.email).toLowerCase(), String(body.password)])).rows[0]
      if (!u) throw new Fail(400, 'Invalid login credentials', 'invalid_credentials')
      if (!u.email_confirmed_at) throw new Fail(400, 'Email not confirmed', 'email_not_confirmed')
      return session(u)
    }
    if (path === 'token') {
      const u = (await db.query('delete from auth.refresh_tokens r using auth.users u where r.token = $1 and u.id = r.user_id returning u.*', [body.refresh_token])).rows[0]
      if (!u) throw new Fail(400, 'Invalid Refresh Token: Refresh Token Not Found', 'refresh_token_not_found')
      return session(u)
    }
    if (path === 'signup') { const u = await addUser({ email: body.email, password: body.password, user: body.data, ready: false }); mail('signup', u.email); return userJson(u) }
    if (path === 'resend' || path === 'recover') {
      const email = clean(body.email), kind = path === 'recover' ? 'recovery' : 'signup'
      if ((await db.query('select 1 from auth.users where email = $1 and (email_confirmed_at is null) = $2', [email, kind === 'signup'])).rows.length) mail(kind, email)
      return {}
    }
    if (path === 'verify') {
      const email = clean(body.email), key = `${body.type === 'recovery' ? 'recovery' : 'signup'}:${email}`, c = codes.get(key)
      if (!c || c.until < Date.now() || c.code !== String(body.token)) throw new Fail(403, 'Token has expired or is invalid', 'otp_expired')
      codes.delete(key)
      return session((await db.query('update auth.users set email_confirmed_at = coalesce(email_confirmed_at, now()) where email = $1 returning *', [email])).rows[0])
    }
    if (path === 'logout') { if (claims?.sub) await db.query('delete from auth.refresh_tokens where user_id = $1', [claims.sub]); return null }
    if (path === 'user' && req.method === 'PUT' && claims?.sub) {
      if (body.password !== undefined) { if (String(body.password).length < 8) throw new Fail(422, 'Password should be at least 8 characters.', 'weak_password'); await db.query("update auth.users set encrypted_password = extensions.crypt($1, extensions.gen_salt('bf')) where id = $2", [body.password, claims.sub]) }
    }
    if (path === 'user' && claims?.sub) return userJson((await db.query('select * from auth.users where id = $1', [claims.sub])).rows[0])
    if (path === 'admin/users' && req.method === 'POST') {
      if (claims?.role !== 'service_role') throw new Fail(403, 'User not allowed', 'not_admin')
      return userJson(await addUser({ email: body.email, password: body.password, user: body.user_metadata, app: body.app_metadata }))
    }
    if (path.startsWith('admin/users/') && req.method === 'PUT') {
      if (claims?.role !== 'service_role') throw new Fail(403, 'User not allowed', 'not_admin')
      return userJson((await db.query("update auth.users set encrypted_password = extensions.crypt($1, extensions.gen_salt('bf')) where id = $2 returning *", [body.password, path.slice(12)])).rows[0])
    }
    throw new Fail(404, 'Not found')
  }

  // --- Database (the part of PostgREST the apps use) ---
  function where(params, args) {
    const out = []
    for (const [k, v] of params) {
      if (['select', 'order', 'limit', 'on_conflict', 'columns', 'offset'].includes(k)) continue
      const m = /^(not\.)?(eq|neq|gt|gte|lt|lte|is|in)\.([\s\S]*)$/.exec(v)
      if (!m) throw new Fail(400, `Filter not supported locally: ${k}=${v}`)
      let sql
      if (m[2] === 'is') sql = `${id(k)} is ${m[3] === 'null' ? 'null' : m[3] === 'true' ? 'true' : 'false'}`
      else if (m[2] === 'in') { args.push(m[3].slice(1, -1).split(',').filter(Boolean).map((x) => x.replace(/^"|"$/g, ''))); sql = `${id(k)}::text = any($${args.length}::text[])` }
      else { args.push(m[3]); sql = `${id(k)} ${{ eq: '=', neq: '<>', gt: '>', gte: '>=', lt: '<', lte: '<=' }[m[2]]} $${args.length}` }
      out.push(m[1] ? `not (${sql})` : sql)
    }
    return out.length ? ` where ${out.join(' and ')}` : ''
  }
  const list = (s) => (!s || s === '*' ? '*' : s.split(',').map((c) => id(c.trim())).join(', '))
  // A plain list is a PostgreSQL array; everything else with a shape is JSON.
  const val = (v) => (Array.isArray(v) && v.every((x) => typeof x !== 'object') ? `{${v.map((x) => JSON.stringify(String(x))).join(',')}}` : v !== null && typeof v === 'object' ? JSON.stringify(v) : v)
  async function rest(req, path, url, body, claims, res) {
    const q = url.searchParams, one = (req.headers.accept || '').includes('vnd.pgrst.object')
    if (path.startsWith('rpc/')) {
      const keys = Object.keys(body || {}), r = await as(claims, (tx) => tx.query(`select public.${id(path.slice(4))}(${keys.map((k, i) => `${id(k)} => $${i + 1}`).join(', ')}) as v`, keys.map((k) => val(body[k]))))
      const v = r.rows[0]?.v
      return v === '' || v === undefined ? null : v
    }
    const table = `public.${id(path)}`, args = [], prefer = req.headers.prefer || ''
    let sql
    if (req.method === 'GET') {
      sql = `select ${list(q.get('select'))} from ${table}${where(q, args)}`
      if (q.get('order')) sql += ` order by ${q.get('order').split(',').map((o) => { const [c, ...d] = o.split('.'); return `${id(c)} ${d.includes('desc') ? 'desc' : 'asc'}${d.includes('nullslast') ? ' nulls last' : ''}` }).join(', ')}`
      if (q.get('limit')) sql += ` limit ${Number(q.get('limit')) | 0}`
    } else {
      const back = prefer.includes('return=representation') ? ` returning ${list(q.get('select'))}` : ''
      if (req.method === 'POST') {
        const rows = [].concat(body), cols = Object.keys(rows[0])
        sql = `insert into ${table} (${cols.map(id).join(', ')}) values ${rows.map((r) => `(${cols.map((c) => { args.push(val(r[c] ?? null)); return `$${args.length}` }).join(', ')})`).join(', ')}`
        if (prefer.includes('merge-duplicates')) { const on = (q.get('on_conflict') || 'id').split(','); sql += ` on conflict (${on.map(id).join(', ')}) do update set ${cols.filter((c) => !on.includes(c)).map((c) => `${id(c)} = excluded.${id(c)}`).join(', ')}` }
      } else if (req.method === 'PATCH') sql = `update ${table} set ${Object.keys(body).map((c) => { args.push(val(body[c])); return `${id(c)} = $${args.length}` }).join(', ')}${where(q, args)}`
      else if (req.method === 'DELETE') sql = `delete from ${table}${where(q, args)}`
      sql += back
      if (!back) { await as(claims, (tx) => tx.query(sql, args)); res.statusCode = req.method === 'POST' ? 201 : 204; return undefined }
    }
    const { rows } = await as(claims, (tx) => tx.query(sql, args))
    if (one && rows.length !== 1) throw new Fail(406, 'JSON object requested, multiple (or no) rows returned', 'PGRST116')
    return one ? rows[0] : rows
  }

  // --- Photos ---
  async function storage(req, path, raw, claims, res, url) {
    let m
    if ((m = /^object\/sign\/([^/]+)\/(.+)$/.exec(path)) && req.method === 'POST') {
      const ok = await as(claims, (tx) => tx.query('select 1 from storage.objects where bucket_id = $1 and name = $2', [m[1], m[2]]))
      if (!ok.rows.length) throw new Fail(400, 'Object not found')
      return { signedURL: `/object/sign/${m[1]}/${m[2]}?token=${sign({ url: `${m[1]}/${m[2]}`, exp: Math.floor(Date.now() / 1000) + (JSON.parse(raw).expiresIn || 3600) })}` }
    }
    if (m && req.method === 'GET') {
      if (verify(url.searchParams.get('token'))?.url !== `${m[1]}/${m[2]}`) throw new Fail(400, 'InvalidJWT')
      const mime = (await db.query('select mime from storage.objects where bucket_id = $1 and name = $2', [m[1], m[2]])).rows[0]?.mime
      res.setHeader('content-type', mime || 'image/jpeg')
      return dir ? readFileSync(file(m[2])) : files.get(m[2])
    }
    if ((m = /^object\/([^/]+)\/(.+)$/.exec(path)) && req.method === 'POST') {
      let mime = req.headers['content-type'] || '', data = raw
      if (mime.startsWith('multipart/')) { const f = [...(await new Response(raw, { headers: { 'content-type': mime } }).formData()).values()].find((x) => typeof x === 'object'); mime = f.type; data = Buffer.from(await f.arrayBuffer()) }
      const b = (await db.query('select * from storage.buckets where id = $1', [m[1]])).rows[0]
      if (!b) throw new Fail(404, 'Bucket not found')
      if (!b.allowed_mime_types.includes(mime)) throw new Fail(415, `mime type ${mime} is not supported`)
      if (data.length > b.file_size_limit) throw new Fail(413, 'The object exceeded the maximum allowed size')
      await as(claims, (tx) => tx.query('insert into storage.objects (bucket_id, name, mime) values ($1,$2,$3)', [m[1], m[2], mime]))
      dir ? writeFileSync(file(m[2]), data) : files.set(m[2], data)
      return { Id: m[2], Key: `${m[1]}/${m[2]}` }
    }
    throw new Fail(404, 'Not found')
  }

  const request = async (req, res) => {
    const url = new URL(req.url, 'http://local'), [, area, , ...rest_] = url.pathname.split('/'), path = decodeURIComponent(rest_.join('/'))
    res.setHeader('access-control-allow-origin', '*'); res.setHeader('access-control-allow-headers', req.headers['access-control-request-headers'] || '*'); res.setHeader('access-control-allow-methods', '*')
    if (req.method === 'OPTIONS') return res.end()
    try {
      const parts = []; let size = 0
      for await (const c of req) { size += c.length; if (size > 8e6) throw new Fail(413, 'Too large'); parts.push(c) }
      const raw = Buffer.concat(parts), claims = verify((req.headers.authorization || '').replace(/^Bearer /i, '')) || verify(req.headers.apikey)
      if (url.pathname === '/health') return res.end('ok')
      if (url.pathname === '/dev/mail') return res.end(codes.get(`${url.searchParams.get('kind')}:${clean(url.searchParams.get('email'))}`)?.code || '')
      if ((req.headers.authorization || '').startsWith('Bearer') && !verify(req.headers.authorization.slice(7))) throw new Fail(401, 'JWT expired', 'PGRST301')
      const body = area !== 'storage' && raw.length ? JSON.parse(raw) : {}
      const out = area === 'auth' ? await auth(req, path, url, body, claims) : area === 'rest' ? await rest(req, path, url, body, claims, res) : area === 'storage' ? await storage(req, path, raw, claims, res, url) : (() => { throw new Fail(404, 'Not found') })()
      if (Buffer.isBuffer(out)) return res.end(out)
      if (out === undefined || (area === 'auth' && out === null)) { if (res.statusCode === 200) res.statusCode = 204; return res.end() }
      res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(out))
    } catch (e) {
      const status = e.status || (e.code === '42501' ? 403 : /^[0-9A-Z]{5}$/.test(e.code || '') ? 400 : 500)
      if (status === 500) console.error(e)
      res.statusCode = status; res.setHeader('content-type', 'application/json')
      res.end(JSON.stringify({ code: e.code, error_code: e.code, message: e.message, msg: e.message, details: e.detail || null, hint: null }))
    }
  }

  // --- Realtime: row changes, checked against the reader's own policies before sending ---
  const socks = new Set()
  const connect = (ws, req) => {
    const v2 = new URL(req.url, 'http://local').searchParams.get('vsn')?.startsWith('2')
    const c = { ws, topics: new Map(), send: (topic, event, payload, ref = null, join = null) => ws.readyState === 1 && ws.send(JSON.stringify(v2 ? [join, ref, topic, event, payload] : { topic, event, payload, ref, join_ref: join })) }
    socks.add(c); ws.on('close', () => socks.delete(c)); ws.on('error', () => {})
    ws.on('message', (m) => {
      let x; try { x = JSON.parse(m) } catch { return }
      const { topic, event, payload, ref, join_ref } = Array.isArray(x) ? { join_ref: x[0], ref: x[1], topic: x[2], event: x[3], payload: x[4] } : x
      if (event === 'phx_join') {
        const subs = (payload?.config?.postgres_changes || []).map((s, i) => ({ ...s, id: i + 1 }))
        c.topics.set(topic, { subs, claims: verify(payload?.access_token), join: join_ref })
        c.send(topic, 'phx_reply', { status: 'ok', response: { postgres_changes: subs } }, ref, join_ref)
        c.send(topic, 'system', { status: 'ok', extension: 'postgres_changes', message: 'Subscribed to PostgreSQL', channel: topic.replace('realtime:', '') }, null, join_ref)
      } else if (event === 'access_token') { const t = c.topics.get(topic); if (t) t.claims = verify(payload?.access_token) || t.claims }
      else { if (event === 'phx_leave') c.topics.delete(topic); c.send(topic, 'phx_reply', { status: 'ok', response: {} }, ref, join_ref) }
    })
  }
  await db.listen('changes', async (text) => {
    const ch = JSON.parse(text), key = ch.table === 'truck_locations' ? 'trip_id' : 'id'
    for (const c of socks) for (const [topic, t] of c.topics) {
      const ids = t.subs.filter((s) => s.table === ch.table && ['*', ch.type].includes(s.event) && (!s.filter || (() => { const m = /^(\w+)=eq\.(.*)$/.exec(s.filter); return m && String(ch.row[m[1]]) === m[2] })())).map((s) => s.id)
      if (!ids.length) continue
      const seen = await as(t.claims, (tx) => tx.query(`select 1 from public.${id(ch.table)} where ${id(key)} = $1`, [ch.row[key]])).catch(() => ({ rows: [] }))
      if (seen.rows.length) c.send(topic, 'postgres_changes', { ids, data: { schema: 'public', table: ch.table, type: ch.type, commit_timestamp: new Date().toISOString(), columns: Object.keys(ch.row).map((name) => ({ name, type: 'text' })), record: ch.row, old_record: {}, errors: null } }, null, t.join)
    }
  })

  const server = createServer(request)
  // Attach ws after binding so a failed listen cannot emit an unhandled ws error.
  try {
    await new Promise((ok, no) => {
      server.once('error', no)
      server.listen(port, '0.0.0.0', () => { server.off('error', no); ok() })
    })
  } catch (error) {
    if (dir === null && port === 0 && ['EPERM', 'EACCES'].includes(error.code)) {
      console.warn('TCP unavailable. Testing HTTP and realtime handlers in memory.')
      const { memoryTransport } = await import('./memory-transport.mjs')
      return { db, port: 54321, memory: memoryTransport(request, connect), stop: () => db.close() }
    }
    await db.close()
    throw error
  }
  new WebSocketServer({ server, path: '/realtime/v1/websocket' }).on('connection', connect)
  if (!quiet) {
    let lan = []
    try {
      lan = Object.values(networkInterfaces()).flat().filter((n) => n.family === 'IPv4' && !n.internal).map((n) => n.address)
    } catch {
      console.warn('Cannot list network interfaces. Use localhost for the demo.')
    }
    console.log(`Local Supabase is ready: http://localhost:${port}${lan.length ? `\nFor phones on the same Wi-Fi: ${lan.map((a) => `http://${a}:${port}`).join('  or  ')}` : ''}\nAnon key: ${ANON_KEY}`)
  }
  return { db, port: server.address().port, stop: async () => { for (const c of socks) c.ws.terminate(); server.closeAllConnections(); server.close(); await db.close() } }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--reset')) { for (const d of ['pg', 'files']) rmSync(join(here, '.data', d), { recursive: true, force: true }); const s = await start({ port: 0, quiet: true }); await s.stop(); console.log('Demo data is ready.') }
  else await start({ port: Number(process.env.PORT) || 54321 })
}

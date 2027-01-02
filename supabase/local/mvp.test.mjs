// The MVP flow from the plan, plus the security rules, through the real supabase-js client.
import { password as demoPassword } from './config.mjs'
import { randomBytes } from 'node:crypto'
const [crew, signup, original, changed] = Array.from({ length: 4 }, () => randomBytes(12).toString('hex'))
import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { createClient } from '@supabase/supabase-js'
import { ANON_KEY, SERVICE_KEY, start } from './server.mjs'

let s, url
const c = {}
const request = (...args) => (s.memory?.fetch ?? fetch)(...args)
const client = (key = ANON_KEY) => createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
  ...(s.memory && { global: { fetch: request }, realtime: { transport: s.memory.transport } })
})
const signIn = async (email, password = demoPassword) => { const x = client(); const { error } = await x.auth.signInWithPassword({ email, password }); assert.equal(error, null); return x }
const ok = async (p) => { const { data, error } = await p; assert.equal(error, null, error?.message); return data }
const bad = async (p) => { const { error } = await p; assert.ok(error, 'expected this to be refused'); return error }
const until = async (fn, ms = 4000) => { const end = Date.now() + ms; while (Date.now() < end) { if (await fn()) return; await new Promise((r) => setTimeout(r, 40)) } assert.fail('timed out') }
const home = () => ok(c.resident.rpc('resident_home'))

before(async () => {
  s = await start({ dir: null, port: 0, quiet: true }); url = `http://localhost:${s.port}`
  // A pickup today at any hour, so the tests do not depend on the clock.
  await s.db.exec("delete from schedules where dow = extract(dow from private.today()); insert into schedules (route_id, dow, waste, start_time, end_time) select id, extract(dow from private.today())::int, 'wet', '00:00', '23:59:59' from routes")
  c.admin = await signIn('admin@demo.lk'); c.resident = await signIn('resident@demo.lk'); c.other = await signIn('resident3@demo.lk')
})
after(async () => { for (const x of Object.values(c)) x.removeAllChannels?.(); await s?.stop() })

test('1-2. the council registers a driver and truck and assigns the route', async () => {
  const council = (await ok(c.admin.from('profiles').select('council_id').eq('role', 'admin').limit(1)))[0].council_id
  await ok(client(SERVICE_KEY).auth.admin.createUser({ email: 'dr-300@drivers.cleenfleet.lk', password: crew, email_confirm: true, user_metadata: { full_name: 'New Driver' }, app_metadata: { role: 'driver', council_id: council, code: 'DR-300' } }))
  const truck = await ok(c.admin.from('trucks').insert({ council_id: council, code: 'GT-300', plate: 'WP XX-0300' }).select().single())
  const driver = await ok(c.admin.from('drivers').select('*').eq('code', 'DR-300').single())
  const [route] = await ok(c.admin.from('routes').update({ driver_id: driver.id, truck_id: truck.id }).eq('code', 'C-04').select())
  assert.equal(route.driver_id, driver.id); c.route = route.id
  c.driver = await signIn('dr-300@drivers.cleenfleet.lk', crew)
})

test('only a passed check for today can open a shift, including after a retry', async () => {
  const driver = c.driver, id = (await driver.auth.getUser()).data.user.id
  const row = () => ok(c.admin.from('driver_checks').select('*').eq('driver_id', id).single())
  const stopped = async () => assert.match((await bad(driver.rpc('start_trip'))).message, /approval/)
  await stopped()
  await ok(driver.rpc('check_in', { p_method: 'fingerprint', p_photo: id + '/check.jpg' }))
  const check = await row()
  await bad(driver.rpc('check_in', { p_method: 'password' }))
  await stopped()
  await ok(c.admin.rpc('decide_check', { p_id: check.id, p_ok: false }))
  await bad(c.admin.rpc('decide_check', { p_id: check.id, p_ok: true }))
  await stopped()
  await ok(driver.rpc('check_in', { p_method: 'password' }))
  const retry = await row()
  assert.equal(retry.status, 'waiting')
  assert.equal(retry.method, 'password')
  assert.equal(retry.photo_path, null)
  assert.equal(retry.decided_by, null)
  await stopped()
  await ok(c.admin.rpc('decide_check', { p_id: retry.id, p_ok: true }))
  await bad(c.admin.rpc('decide_check', { p_id: retry.id, p_ok: false }))
})

test('3-5. the truck starts, moves on the resident map, and rings once within 500 m', { timeout: 15000 }, async () => {
  assert.equal((await home()).state, 'scheduled')
  const moves = [], notes = []
  await new Promise((ready) => c.resident.channel('r').on('postgres_changes', { event: '*', schema: 'public', table: 'truck_locations', filter: `route_id=eq.${c.route}` }, (p) => moves.push(p.new))
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications' }, (p) => notes.push(p.new.kind)).subscribe((st) => st === 'SUBSCRIBED' && ready()))
  c.trip = await ok(c.driver.rpc('start_trip'))
  await ok(c.driver.rpc('push_location', { p_lat: 6.9176, p_lng: 79.8656 }))
  await until(() => moves.length === 1)
  let h = await home()
  assert.equal(h.state, 'onway'); assert.ok(h.metres > 500); assert.ok(new Date(h.eta) > new Date())
  assert.ok(!notes.includes('near'))
  for (const lat of [6.9101, 6.9095, 6.9088]) await ok(c.driver.rpc('push_location', { p_lat: lat, p_lng: 79.861 }))
  await until(() => moves.length === 4 && notes.includes('near'))
  h = await home()
  assert.equal(h.state, 'near'); assert.equal(notes.filter((k) => k === 'near').length, 1)
})

test('stops, undo, offline time and delay', async () => {
  const stops = await ok(c.driver.from('route_stops').select('*').eq('route_id', c.route).order('seq'))
  const early = new Date(Date.now() - 864e5).toISOString()
  for (const st of stops) await ok(c.driver.rpc('log_pickup', { p_trip: c.trip, p_stop: st.id, p_status: 'collected', p_at: early }))
  const trip = await ok(c.driver.from('trips').select('*').eq('id', c.trip).single()), log = (await ok(c.driver.from('pickup_logs').select('*').eq('trip_id', c.trip)))[0]
  assert.ok(new Date(log.logged_at) >= new Date(trip.started_at))
  assert.equal((await home()).state, 'collected')
  await ok(c.driver.rpc('log_pickup', { p_trip: c.trip, p_stop: stops[5].id, p_status: null }))
  assert.equal((await home()).state, 'near')
  await ok(c.driver.rpc('report_incident', { p_kind: 'roadblock', p_minutes: 30 }))
  const h = await home()
  assert.equal(h.delay.reason, 'roadblock'); assert.ok(new Date(h.eta) - Date.now() > 29 * 60e3)
  await s.db.exec("update trips set started_at = now() - interval '1 hour'; update pickup_logs set logged_at = now() - interval '50 minutes'; update truck_locations set recorded_at = now() - interval '20 minutes'")
  assert.equal((await home()).eta, null); assert.equal((await home()).stale, true)
})

test('the council sees the fleet and the totals, and nobody else does', async () => {
  const f = (await ok(c.admin.rpc('fleet_today'))).find((x) => x.code === 'C-04')
  assert.equal(f.status, 'active'); assert.equal(f.driver, 'New Driver'); assert.equal(f.total, 8); assert.equal(f.collected, 7); assert.equal(f.delay_reason, 'roadblock'); assert.equal(f.stale, true)
  const st = await ok(c.admin.rpc('council_stats', { p_days: 7 }))
  assert.equal(st.days.length, 7); assert.equal(st.days.at(-1).collected, 7); assert.ok(st.routes.find((r) => r.code === 'C-04').trips >= 5); assert.ok(st.hotspots[0].n >= 1); assert.ok(st.drivers.length >= 3); assert.equal(st.reports, 4); assert.equal(st.overdue, 1)
  assert.deepEqual(await ok(c.resident.rpc('fleet_today')), []); assert.equal((await ok(c.resident.rpc('council_stats'))).reports, 0)
  await bad(client().rpc('fleet_today'))
})

test('6-7. a missed pickup is reported with a photo, sent to a crew and resolved', async () => {
  const me = (await c.resident.auth.getUser()).data.user.id, path = `${me}/a.png`
  const px = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')
  await ok(c.resident.storage.from('report-photos').upload(path, px, { contentType: 'image/png' }))
  await bad(c.other.storage.from('report-photos').upload(`${me}/b.png`, px, { contentType: 'image/png' }))
  await bad(c.resident.from('complaints').insert({ type: 'other' }))
  // Seeded history is fully collected. Simulate two missed stops on past runs.
  assert.deepEqual(await ok(c.resident.rpc("report_options")), [])
  await s.db.query(`delete from pickup_logs where stop_id=$1 and trip_id in (
    select id from trips where route_id=$2 and trip_date < private.today() order by trip_date desc limit 2
  )`, [(await home()).stop.id, c.route])
  const options = await ok(c.resident.rpc('report_options'))
  const {day, waste} = options[0]
  const missed = { type: 'missed', pickup_date: day, waste }
  await bad(c.resident.from('complaints').insert({ ...missed, pickup_date: null }))
  await bad(c.resident.from('complaints').insert({ ...missed, pickup_date: '2099-01-01' }))
  await ok(c.resident.from('complaints').insert({ ...missed, photo_path: path }))
  await bad(c.resident.from('complaints').insert(missed))
  assert.ok(!(await ok(c.resident.rpc('report_options'))).some(o => o.day === day))
  const r = (await ok(c.admin.from('complaints').select('*').eq('photo_path', path).single()))
  assert.match(r.code, /^RPT-\d{4}-\d{3}$/); assert.equal(r.address, '42 Flower Road')
  const { signedUrl } = await ok(c.admin.storage.from('report-photos').createSignedUrl(path, 60))
  assert.equal((await request(signedUrl)).headers.get('content-type'), 'image/png')
  await bad(c.other.storage.from('report-photos').createSignedUrl(path, 60))
  await bad(c.resident.rpc('handle_complaint', { p_id: r.id, p_action: 'resolve' }))
  await bad(c.admin.rpc('handle_complaint', { p_id: r.id, p_action: 'close' }))
  await ok(c.admin.rpc('handle_complaint', { p_id: r.id, p_action: 'assign', p_route: c.route }))
  assert.ok((await ok(c.driver.from('complaints').select('*'))).some((x) => x.id === r.id))
  await bad(c.driver.rpc('handle_complaint', { p_id: r.id, p_action: 'resolve' })) // The council asked for a photo.
  await ok(c.driver.rpc('handle_complaint', { p_id: r.id, p_action: 'resolve', p_photo: path }))
  const solved = await ok(c.admin.from('complaints').select('*').eq('id', r.id).single()); assert.equal(solved.resolved_by, solved.crew_driver)
  await ok(c.resident.rpc('confirm_complaint', { p_id: r.id, p_fixed: false }))
  assert.equal((await ok(c.resident.from('complaints').select('*').eq('id', r.id).single())).status, 'open')
  await ok(c.admin.rpc('handle_complaint', { p_id: r.id, p_action: 'resolve', p_reply: 'Collected at noon.' }))
  assert.ok((await ok(c.resident.from('notifications').select('*').eq('kind', 'resolved'))).length >= 2)
})

test('one rating per resolved report, tied to a driver ID rather than a display name', async () => {
  const r = await ok(c.resident.from('complaints').insert({ type: 'overflow', waste: 'wet' }).select('id').single())
  const answer = { p_id: r.id, p_fixed: true, p_stars: 5, p_tags: ['Clean pickup'] }
  const stats = () => ok(c.driver.rpc('driver_stats'))
  await bad(c.resident.rpc('confirm_complaint', answer))
  await ok(c.admin.rpc('handle_complaint', { p_id: r.id, p_action: 'assign', p_route: c.route, p_proof: false }))
  await ok(c.driver.rpc('handle_complaint', { p_id: r.id, p_action: 'resolve' }))
  await bad(c.other.rpc('confirm_complaint', answer))
  for (const n of [null, 0, 6]) await bad(c.resident.rpc('confirm_complaint', { ...answer, p_stars: n }))
  await ok(c.resident.rpc('confirm_complaint', answer))
  await bad(c.resident.rpc('confirm_complaint', { ...answer, p_stars: 1 }))
  await bad(c.resident.rpc('confirm_complaint', { ...answer, p_fixed: false }))
  const row = await ok(c.admin.from('complaints').select('stars,tags,confirmed').eq('id', r.id).single())
  assert.deepEqual(row, { stars: 5, tags: ['Clean pickup'], confirmed: true })
  const id = (await c.driver.auth.getUser()).data.user.id
  await ok(c.driver.from('profiles').update({ full_name: 'Kasun Perera' }).eq('id', id))
  try {
    assert.equal((await stats()).rating, 5)
    assert.equal((await stats()).rating_count, 1)
  } finally {
    await ok(c.driver.from('profiles').update({ full_name: 'New Driver' }).eq('id', id))
  }
})

test('a future visit cannot be completed early, and past reports do not clear today', async () => {
  const [past] = await ok(c.resident.rpc('report_options'))
  const r = await ok(c.resident.from('complaints').insert({ type: 'missed', pickup_date: past.day, waste: past.waste }).select('id').single())
  const start = new Date(Date.now() + 3600000), end = new Date(Date.now() + 7200000)
  const assign = { p_id: r.id, p_action: 'assign', p_route: c.route, p_proof: false }
  await bad(c.admin.rpc('handle_complaint', { ...assign, p_start: end.toISOString(), p_end: start.toISOString() }))
  await ok(c.admin.rpc('handle_complaint', { ...assign, p_start: start.toISOString(), p_end: end.toISOString() }))
  for (const actor of [c.admin, c.driver]) {
    const error = await bad(actor.rpc('handle_complaint', { p_id: r.id, p_action: 'resolve' }))
    assert.match(error.message, /not started/)
  }
  await ok(c.admin.rpc('handle_complaint', assign))
  await ok(c.driver.rpc('handle_complaint', { p_id: r.id, p_action: 'resolve' }))
  assert.notEqual((await home()).state, 'collected')
})

test('8. ending the route stops tracking', async () => {
  await ok(c.driver.rpc('end_trip'))
  assert.equal((await ok(c.admin.from('truck_locations').select('*').eq('trip_id', c.trip))).length, 0)
  await bad(c.driver.rpc('push_location', { p_lat: 6.9, p_lng: 79.8 }))
  assert.equal((await home()).state, 'missed')
})

test('reject the wrong waste category and clear unrelated Other fields', async () => {
  const today = (await s.db.query('select private.today() as day')).rows[0].day
  await bad(c.resident.from('complaints').insert({ type: 'missed', pickup_date: today, waste: 'general' }))
  const other = await ok(c.resident.from('complaints').insert({ type: 'other', other: 'Street issue', pickup_date: today, waste: 'wet' }).select('*').single())
  assert.equal(other.pickup_date, null)
  assert.equal(other.waste, null)
  assert.equal((await home()).state, 'missed')
})

test('a follow-up fixes only the reported stop and date, and reopening restores the original state', async () => {
  const today = (await s.db.query('select private.today() as day')).rows[0].day
  const h = await home()
  const r = await ok(c.resident.from('complaints').insert({ type: 'missed', pickup_date: today, waste: 'wet' }).select('*').single())
  assert.equal(r.pickup_stop_id, h.stop.id)
  const assign = { p_id: r.id, p_action: 'assign', p_route: c.route, p_proof: false }
  const resolve = { p_id: r.id, p_action: 'resolve' }
  await ok(c.admin.rpc('handle_complaint', assign))
  assert.equal((await home()).state, 'missed')
  await ok(c.driver.rpc('handle_complaint', resolve))
  assert.equal((await home()).state, 'collected')
  assert.ok((await home()).collected_at)
  await ok(c.resident.rpc('confirm_complaint', { p_id: r.id, p_fixed: false }))
  assert.equal((await home()).state, 'missed')
  await ok(c.admin.rpc('handle_complaint', resolve))
  await ok(c.resident.rpc('confirm_complaint', { p_id: r.id, p_fixed: true, p_stars: 5 }))
  assert.equal((await home()).state, 'collected')
})

test('people see and change only what is theirs', async () => {
  const anon = client()
  await bad(anon.from('profiles').select('*'))
  await bad(anon.rpc('resident_home'))
  assert.equal((await ok(c.resident.from('profiles').select('*'))).length, 1)
  assert.ok((await ok(c.other.from('trips').select('*'))).every((x) => x.route_id !== c.route))
  assert.ok((await ok(c.other.from('complaints').select('*'))).every((x) => x.address === '7 Rosmead Place'))
  await bad(c.resident.from('profiles').update({ role: 'admin' }).eq('role', 'resident'))
  await bad(c.resident.from('trucks').insert({ code: 'X', plate: 'X', council_id: '10000000-0000-4000-8000-000000000001' }))
  assert.equal((await ok(c.driver.from('routes').update({ area: 'x' }).eq('code', 'C-04').select())).length, 0)
  await bad(c.resident.from('announcements').insert({ title: 'Hi', council_id: '10000000-0000-4000-8000-000000000001' }))
  await bad(c.resident.rpc('start_trip'))
  // Asking for a role at sign-up must not work.
  const x = client(), code = async (kind, email) => (await request(`${url}/dev/mail?kind=${kind}&email=${email}`)).text()
  const up = await ok(x.auth.signUp({ email: 'sneaky@demo.lk', password: signup, options: { data: { role: 'admin', title: 'admin', full_name: 'S' } } }))
  assert.equal(up.session, null)
  assert.equal((await bad(x.auth.signInWithPassword({ email: 'sneaky@demo.lk', password: signup }))).code, 'email_not_confirmed')
  await bad(x.auth.verifyOtp({ email: 'sneaky@demo.lk', token: '000000', type: 'signup' }))
  await ok(x.auth.verifyOtp({ email: 'sneaky@demo.lk', token: await code('signup', 'sneaky@demo.lk'), type: 'signup' }))
  assert.equal((await ok(x.from('profiles').select('*').single())).role, 'resident')
  assert.equal((await ok(x.rpc('resident_home'))).needs_home, true)
  // The street chosen on the sign-up page becomes the home, and a lost password can be replaced.
  const stops = await ok(anon.from('route_stops').select('id,name')), y = client(), email = 'new@demo.lk'
  await bad(anon.from('routes').select('driver_id'))
  await ok(y.auth.signUp({ email, password: original, options: { data: { full_name: 'New Person', stop: stops.find((s) => s.name === 'Flower Road').id, address: '9 Flower Road' } } }))
  await ok(y.auth.verifyOtp({ email, token: await code('signup', email), type: 'signup' }))
  assert.equal((await ok(y.rpc('resident_home'))).home.address, '9 Flower Road')
  const z = client(); await ok(z.auth.resetPasswordForEmail(email))
  await ok(z.auth.verifyOtp({ email, token: await code('recovery', email), type: 'recovery' })); await ok(z.auth.updateUser({ password: changed }))
  await signIn(email, changed)
})

test('announcements and timetable changes reach the right homes', async () => {
  const council = '10000000-0000-4000-8000-000000000001'
  await ok(c.admin.from('announcements').insert({ council_id: council, title: 'Poya day', body: 'No pickup.', route_id: c.route }))
  assert.equal((await ok(c.resident.from('notifications').select('*').eq('kind', 'announcement'))).filter((n) => n.data.title === 'Poya day').length, 1)
  assert.equal((await ok(c.other.from('notifications').select('*').eq('kind', 'announcement'))).length, 0)
  await ok(c.admin.from('schedules').upsert({ route_id: c.route, dow: 0, waste: 'general', start_time: '08:00', end_time: '11:00' }, { onConflict: 'route_id,dow' }))
  assert.equal((await ok(c.resident.from('notifications').select('*').eq('kind', 'schedule'))).length, 1)
})

test('shift start, stop photo, handover to another driver, drop-off and roles', async () => {
  const kasun = await signIn('dr-211@drivers.cleenfleet.lk'), nimal = await signIn('dr-219@drivers.cleenfleet.lk'), desk = await signIn('dispatch@demo.lk')
  const route = '20000000-0000-4000-8000-000000000006'
  const today = (await s.db.query('select private.today() as day')).rows[0].day
  // Yesterday's approval is not valid for today's extra shift.
  await s.db.query('delete from schedules where route_id = $1 and dow = extract(dow from private.today())', [route])
  await bad(kasun.rpc('start_trip', { p_waste: 'recycle' }))
  await ok(kasun.rpc('check_in', { p_method: 'password' }))
  const check = await ok(kasun.from('driver_checks').select('id').eq('day', today).single())
  await ok(desk.rpc('decide_check', { p_id: check.id, p_ok: true }))
  assert.match((await bad(kasun.rpc('start_trip'))).message, /waste type/)
  const trip = await ok(kasun.rpc('start_trip', { p_waste: 'recycle', p_crew: ['CR-122'], p_checks: { brakes: true } })), stops = await ok(kasun.from('route_stops').select('*').eq('route_id', '20000000-0000-4000-8000-000000000006').order('seq'))
  const extra = await ok(c.other.rpc('resident_home'))
  assert.equal(extra.today, null)
  assert.equal(extra.truck.waste, 'recycle')
  await bad(kasun.rpc('note_pickup', { p_trip: trip, p_stop: stops[0].id, p_note: 'Gate locked' }))
  await ok(kasun.rpc('log_pickup', { p_trip: trip, p_stop: stops[0].id, p_status: 'blocked' })); await ok(kasun.rpc('note_pickup', { p_trip: trip, p_stop: stops[0].id, p_note: 'Gate locked' }))
  assert.equal((await ok(desk.from('pickup_logs').select('*').eq('trip_id', trip)))[0].note, 'Gate locked')
  const h = await ok(kasun.rpc('ask_handover', { p_reason: 'Phone problem' }))
  await bad(kasun.rpc('decide_handover', { p_id: h, p_driver: '40000000-0000-4000-8000-000000000219', p_ok: true }))
  await ok(desk.rpc('decide_handover', { p_id: h, p_driver: '40000000-0000-4000-8000-000000000219', p_ok: true }))
  await bad(kasun.rpc('push_location', { p_lat: 6.9, p_lng: 79.8 })); await ok(nimal.rpc('push_location', { p_lat: 6.9142, p_lng: 79.8699, p_battery: 40 }))
  await ok(nimal.rpc('end_trip')); await ok(nimal.rpc('save_dropoff', { p_trip: trip, p_weight: 4.2, p_ticket: 'WB-1' })); await ok(desk.rpc('check_dropoff', { p_trip: trip, p_ok: true }))
  // The council can start a handover itself, and put a free truck and driver on an empty route.
  const r6 = '20000000-0000-4000-8000-000000000006', r9 = '20000000-0000-4000-8000-000000000009', put = { p_route: r9, p_truck: '30000000-0000-4000-8000-000000000109', p_driver: '40000000-0000-4000-8000-000000000211' }
  await bad(kasun.rpc('ask_handover', { p_reason: 'x', p_route: r6 })); await ok(desk.rpc('decide_handover', { p_id: await ok(desk.rpc('ask_handover', { p_reason: 'No signal', p_route: r6 })), p_driver: null, p_ok: false }))
  await bad(kasun.rpc('assign_route', put)); await bad(desk.rpc('assign_route', { ...put, p_truck: '30000000-0000-4000-8000-000000000112' })); await ok(desk.rpc('assign_route', put))
  assert.equal((await ok(kasun.from('notifications').select('*').eq('kind', 'route')))[0].data.route, 'C-09')
  assert.ok((await ok(desk.rpc('council_stats', { p_days: 30, p_ward: 'Ward 35' }))).routes.every((r) => r.ward === 'Ward 35'))
  await bad(desk.rpc('set_staff', { p_user: '40000000-0000-4000-8000-000000000001', p_title: 'viewer' }))
  await ok(c.admin.rpc('set_staff', { p_user: '40000000-0000-4000-8000-000000000002', p_title: 'viewer' }))
  await bad(desk.rpc('check_dropoff', { p_trip: trip, p_ok: false }))
})

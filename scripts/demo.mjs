// Runs the whole system on one computer: database, both phone apps in the browser, and the council website.
// Usage: npm run demo            (add --build after changing the code)
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { networkInterfaces } from 'node:os'
import { dirname, extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'
import { start, SERVICE_KEY } from '../supabase/local/server.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), rebuild = process.argv.includes('--build')
const run = (cmd, cwd) => { console.log(`\n> ${cmd}`); const r = spawnSync(cmd, { cwd, stdio: 'inherit', shell: true, env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1' } }); if (r.status) process.exit(r.status) }
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.ico': 'image/x-icon', '.ttf': 'font/ttf', '.svg': 'image/svg+xml' }

for (const app of ['resident-app', 'driver-app']) if (rebuild || !existsSync(join(root, 'apps', app, 'dist', 'index.html'))) run('npx expo export -p web', join(root, 'apps', app))
if (rebuild || !existsSync(join(root, 'apps/admin-dashboard/.next/BUILD_ID'))) run('npx next build', join(root, 'apps/admin-dashboard'))

const { db } = await start().catch(error => {
  if (error.syscall !== 'listen') throw error
  if (error.code === 'EADDRINUSE') console.error('Port 54321 is busy. Check for another running demo or local Supabase instance.')
  else if (['EPERM', 'EACCES'].includes(error.code)) console.error('This environment blocks listening on port 54321. Run npm run demo in a local terminal with TCP access. No administrator password is needed.')
  else throw error
  process.exit(1)
})
// The demo should work at any hour, so today's pickup window is moved around the current time when it has already passed.
await db.exec(`with t as (select (now() at time zone 'Asia/Colombo')::time n, extract(dow from private.today())::int d)
  insert into schedules (route_id, dow, waste, start_time, end_time)
  select r.id, t.d, 'wet', case when t.n > '20:55' then '20:55' else date_trunc('hour', t.n)::time end, case when t.n > '20:55' then '23:59' else date_trunc('hour', t.n)::time + interval '3 hours' end from routes r, t
  where not exists (select 1 from schedules s where s.route_id = r.id and s.dow = t.d and s.end_time > t.n)
  on conflict (route_id, dow) do update set start_time = excluded.start_time, end_time = excluded.end_time`)
const serve = (app, port) => createServer((req, res) => {
  const dist = join(root, 'apps', app, 'dist'), p = normalize(join(dist, decodeURIComponent(new URL(req.url, 'http://x').pathname)))
  // Use the packaged brand mark even when Expo omitted the ICO from a cached export.
  if (p === join(dist, 'cleenfleet-v2.png')) {
    res.setHeader('content-type', 'image/png')
    return res.end(readFileSync(join(root, 'apps', app, 'assets', 'favicon.png')))
  }
  const f = p.startsWith(dist) && existsSync(p) && statSync(p).isFile() ? p : join(dist, 'index.html')
  if (f === join(dist, 'index.html')) {
    const html = readFileSync(f, 'utf8').replace(/<link[^>]*rel="icon"[^>]*>/gi, '')
    res.setHeader('content-type', 'text/html; charset=utf-8')
    return res.end(html.replace('</head>', '<link rel="icon" type="image/png" href="/cleenfleet-v2.png"></head>'))
  }
  res.setHeader('content-type', TYPES[extname(f)] ?? 'application/octet-stream'); res.end(readFileSync(f))
}).listen(port)
await db.query("select st_dwithin(st_point(0, 0)::geography, st_point(0, 0)::geography, 1)")
serve('resident-app', 8081); serve('driver-app', 8082)
// Next also enumerates LAN addresses when no hostname is supplied.
let hostname = ''
try { networkInterfaces() } catch { hostname = ' -H 127.0.0.1' }
const next = spawn('npx next start -p 3000' + hostname, { cwd: join(root, 'apps/admin-dashboard'), shell: true, stdio: 'inherit', env: { ...process.env, LOCAL_SERVICE_KEY: SERVICE_KEY } })
process.on('exit', () => next.kill())
console.log('\nResident app   http://localhost:8081\nDriver app     http://localhost:8082\nCouncil site   http://localhost:3000\nDemo accounts  supabase/seed.sql (password in supabase/local/.data/demo.json)\n')

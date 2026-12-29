import { spawn } from 'node:child_process'
import { SERVICE_KEY } from '../supabase/local/server.mjs'
const child = spawn('npm run dev -w admin-dashboard', {
  shell: true, stdio: 'inherit', env: { ...process.env, LOCAL_SERVICE_KEY: SERVICE_KEY }
})
child.on('exit', code => process.exit(code ?? 1))

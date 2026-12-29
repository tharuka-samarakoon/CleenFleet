import { randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
const folder = new URL('./.data/', import.meta.url)
mkdirSync(folder, { recursive: true, mode: 0o700 })
const file = new URL('demo.json', folder)
if (!existsSync(file)) {
  const secret = randomBytes(32).toString('hex')
  const password = randomBytes(10).toString('hex')
  writeFileSync(file, JSON.stringify({ secret, password }), { mode: 0o600, flag: 'wx' })
}
const { secret, password } = JSON.parse(readFileSync(file, 'utf8'))
if (!/^[a-f0-9]{64}$/.test(secret) || !/^[a-f0-9]{20}$/.test(password)) throw Error('Invalid local demo configuration')
export { secret, password }

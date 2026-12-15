import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { mkdirSync, readFileSync, writeFileSync, renameSync, existsSync } from 'node:fs'
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

export const directory = resolve(process.env.PORTFOLIO_DATA_DIR || join(homedir(), '.portfolio-template'))
mkdirSync(directory, { recursive: true, mode: 0o700 })

export function read(name, fallback) {
  const path = join(directory, name + '.json')
  return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : fallback
}

export function save(name, value) {
  const path = join(directory, name + '.json')
  writeFileSync(path + '.tmp', JSON.stringify(value, null, 2), { mode: 0o600 })
  renameSync(path + '.tmp', path)
}

const derive = (password, salt) => promisify(scrypt)(password, salt, 64, {
  N: 131072, r: 8, p: 1, maxmem: 192 * 1024 * 1024,
})

export async function setPassword(password) {
  const salt = randomBytes(24).toString('hex')
  const hash = (await derive(password, salt)).toString('hex')
  save('admin', { salt, hash })
}

export async function matches(password, account) {
  return timingSafeEqual(await derive(password, account.salt), Buffer.from(account.hash, 'hex'))
}

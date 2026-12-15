import express from 'express'
import { randomBytes, randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { directory, read, save, matches } from './storage.js'
import { email } from '../src/content.js'
import { originals, records } from '../src/portfolio.js'

const files = join(directory, 'files')
mkdirSync(files, { recursive: true, mode: 0o700 })
const changes = () => read('entries', [])
const lifetime = 8 * 60 * 60 * 1000
const sessions = new Map()
const failures = new Map()
let pending = 0
function invalid(message) {
  throw Object.assign(new Error(message), { status: 400 })
}

function upload(value, kind) {
  if (typeof value !== 'string' || !/^data:[^,]*;base64,/.test(value)) invalid('Invalid attachment.')
  const bytes = Buffer.from(value.slice(value.indexOf(',') + 1), 'base64')
  if (bytes.length > 8 * 1024 * 1024) invalid('Choose a file under 8 MB.')
  const header = bytes.subarray(0, 12).toString('hex')
  let extension
  if (kind === 'publication') {
    if (header.startsWith('255044462d')) extension = 'pdf'
    if (header.startsWith('504b0304') && bytes.includes('word/document.xml')) extension = 'docx'
    if (!extension) invalid('Choose a PDF or Word (.docx) paper.')
  } else {
    if (header.startsWith('89504e470d0a1a0a')) extension = 'png'
    if (header.startsWith('ffd8ff')) extension = 'jpg'
    if (/^52494646.{8}57454250/.test(header)) extension = 'webp'
    if (!extension) invalid('Choose a PNG, JPG or WebP image.')
  }
  const name = randomUUID() + '.' + extension
  writeFileSync(join(files, name), bytes, { flag: 'wx', mode: 0o600 })
  return '/api/files/' + name
}

function normalize(data, old, original, entries) {
  const kind = old?.kind ?? data?.kind
  if (!['project', 'experience', 'publication'].includes(kind)) invalid('Select a content type.')
  const item = { id: old?.id ?? randomUUID(), kind }
  function field(key, limit, required = false) {
    const value = typeof data?.[key] === 'string' ? data[key].trim() : ''
    if (required && !value) invalid('Please complete all required fields.')
    if (value.length > limit) invalid('Shorten the ' + key + ' field.')
    item[key] = value
  }
  function link(key) {
    field(key, 2048)
    const value = item[key]
    if (value && (!/^https?:\/\//i.test(value) || !URL.canParse(value))) invalid('Use a full http or https link.')
  }
  field('title', kind === 'publication' ? 350 : 80, true)
  field('year', 48, !original)
  if (kind === 'project') {
    field('field', 48, true)
    field('summary', 220, true)
    field('body', 4000)
    field('stack', 350)
    link('website')
    link('repository')
  } else if (kind === 'experience') {
    field('company', 120, true)
    field('body', 4000, true)
    field('certificate', 100)
  } else {
    field('projectId', 150)
    if (original) item.projectId = original.projectId
    if (item.projectId && !records(entries).some(r => r.kind === 'project' && r.id === item.projectId)) {
      invalid('Select an existing project.')
    }
    link('url')
  }
  if (old?.asset && !data.removeAsset) item.asset = old.asset
  if (kind === 'publication' && item.url && (data.file || item.asset)) invalid('Use either a link or a document.')
  if (kind === 'publication' && !item.url && !item.asset && !data.file && !original) {
    invalid('Upload your paper or enter its web address.')
  }
  if (data.file) item.asset = upload(data.file, kind)
  return item
}

export function portfolioApi() {
  const api = express.Router()
  api.use((req, res, next) => {
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      const origin = req.headers.origin
      if (req.headers['x-portfolio'] !== 'dashboard' || !origin ||
          !URL.canParse(origin) || new URL(origin).host !== req.headers.host) {
        return res.status(403).json({ error: 'Use the dashboard from this site.' })
      }
    }
    next()
  })
  api.get('/entries', (req, res) => res.json(changes()))
  api.get('/files/:name', (req, res) => {
    const name = req.params.name
    if (!/^[a-f0-9-]+\.(pdf|docx|webp|png|jpg)$/.test(name) ||
        !changes().some(e => e.asset === '/api/files/' + name)) return res.sendStatus(404)
    if (/\.(pdf|docx)$/.test(name)) res.attachment(name)
    res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox")
    res.sendFile(name, { root: files })
  })

  api.post('/login', express.json({ limit: '2kb' }), async (req, res) => {
    const account = read('admin')
    if (!account) return res.status(503).json({ error: 'Run npm run admin on the server to set up access.' })
    const ip = req.socket.remoteAddress
    const now = Date.now()
    for (const [key, row] of failures) if (row.until <= now) failures.delete(key)
    for (const [key, row] of sessions) if (row.until <= now) sessions.delete(key)
    const attempts = failures.get(ip) || { count: 0, until: now + 300000 }
    if (pending >= 2 || attempts.count >= 8) return res.status(429).json({ error: 'Please try again in a few minutes.' })
    const { email: user, password } = req.body || {}
    pending++
    let valid
    try {
      valid = typeof password === 'string' && password.length <= 256 &&
        await matches(password, account) && typeof user === 'string' && user.trim().toLowerCase() === email
    } finally { pending-- }
    if (!valid) {
      attempts.count++
      failures.set(ip, attempts)
      return res.status(401).json({ error: 'Incorrect email or password.' })
    }
    failures.delete(ip)
    const token = randomBytes(32).toString('hex')
    sessions.set(token, { until: now + lifetime, salt: account.salt })
    res.cookie('portfolio_admin', token, {
      httpOnly: true, sameSite: 'strict', path: '/api', maxAge: lifetime,
      secure: req.headers.origin.startsWith('https:'),
    })
    res.json({ email })
  })

  api.use((req, res, next) => {
    const token = req.headers.cookie?.match(/(?:^|;\s*)portfolio_admin=([a-f0-9]{64})/)?.[1]
    const session = sessions.get(token)
    if (req.path === '/logout' && req.method === 'POST') {
      sessions.delete(token)
      res.clearCookie('portfolio_admin', { path: '/api' })
      return res.json({})
    }
    if (!session || session.until <= Date.now() || session.salt !== read('admin')?.salt) {
      return res.status(401).json({ error: 'Sign in to continue.' })
    }
    next()
  })
  api.get('/session', (req, res) => res.json({ email }))
  function update(req, res) {
    const entries = changes()
    const id = req.params.id
    const original = originals.find(row => row.id === id)
    const index = entries.findIndex(row => row.id === id)
    const old = entries[index] || original
    if (id && !old) return res.status(404).json({ error: 'Entry no longer exists. Refresh the dashboard.' })
    let item
    if (req.method === 'DELETE') {
      if (index === -1) invalid('Original entries cannot be removed.')
      if (!original && entries.some(row => row.projectId === id)) invalid('Unlink the publication from this project first.')
      entries.splice(index, 1)
    } else {
      item = normalize(req.body, old, original, entries)
      if (index < 0) entries.unshift(item)
      else entries[index] = item
    }
    save('entries', entries)
    if (old?.asset && old.asset !== item?.asset) {
      rmSync(join(files, old.asset.split('/').at(-1)), { force: true })
    }
    res.json(entries)
  }
  const body = express.json({ limit: '12mb' })
  api.post('/entries', body, update)
  api.put('/entries/:id', body, update)
  api.delete('/entries/:id', update)
  api.use((req, res) => res.status(404).json({ error: 'Unknown request.' }))
  api.use((err, req, res, next) => {
    if (err.status === 413) return res.status(413).json({ error: 'Choose a file under 8 MB.' })
    if (err.status === 400) return res.status(400).json({ error: err.type ? 'Invalid request.' : err.message })
    res.status(500).json({ error: 'Could not access portfolio storage.' })
  })
  return api
}

// Mount an Express application so the API also works inside Vite's Connect server.
export function apiServer() {
  const app = express()
  app.disable('x-powered-by')
  app.use('/api', portfolioApi())
  return app
}

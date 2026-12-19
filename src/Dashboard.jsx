import { useEffect, useState } from 'react'
import {
  ArrowRight, ArrowUpRight, BriefcaseBusiness, Check, Eye, EyeOff, FileText,
  LockKeyhole, LogOut, Pencil, Plus, Search,
} from 'lucide-react'
import ChromeRing from './ChromeRing'
import { records, portfolio } from './portfolio'
import Editor from './Editor'
import './dashboard.css'

const sections = {
  project: ['Projects', 'projects'],
  publication: ['Publications', 'research'],
  experience: ['Experience', 'experience'],
}

async function request(path, method = 'GET', data) {
  const response = await fetch('/api/' + path, {
    method,
    headers: { 'Content-Type': 'application/json', 'X-Portfolio': 'dashboard' },
    body: data && JSON.stringify(data),
  })
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('Dashboard unavailable. Start the portfolio server and try again.')
  }
  const result = await response.json()
  if (!response.ok) throw Object.assign(new Error(result.error), { status: response.status })
  return result
}

function SignIn({ enter }) {
  const [shown, show] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function login(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await enter(await request('login', 'POST', Object.fromEntries(new FormData(event.currentTarget))))
    } catch (err) {
      setError(err.message)
    } finally { setBusy(false) }
  }
  return (
    <section className="access">
      <div className="access-art" aria-hidden="true">
        <ChromeRing />
        <span>Aboubaker Tounli</span>
      </div>
      <form onSubmit={login}>
        <div className="db-kicker"><LockKeyhole size={14} /> Owner access</div>
        <h1>Sign in<span>.</span></h1>
        <p>Manage your projects, publications and experience.</p>
        <label>Email address
          <input name="email" type="email" autoComplete="username" required />
        </label>
        <label htmlFor="pass">Password</label>
        <div className="db-password">
          <input id="pass" name="password" type={shown ? 'text' : 'password'} required autoComplete="current-password" />
          <button type="button" aria-label={shown ? 'Hide password' : 'Show password'} onClick={() => show(!shown)}>
            {shown ? <EyeOff size={19} /> : <Eye size={19} />}
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
        <button className="db-primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'} <ArrowRight size={18} /></button>
      </form>
    </section>
  )
}

export default function Dashboard() {
  const [account, setAccount] = useState(undefined)
  const [changes, setChanges] = useState([])
  const [kind, setKind] = useState('project')
  const [query, setQuery] = useState('')
  const [item, edit] = useState(null)
  const [message, notify] = useState('')
  const [problem, fail] = useState('')
  const rows = records(changes)
  const projects = portfolio(changes).gallery
  const filtered = rows.filter(row => row.kind === kind &&
    [row.title, row.company, row.field, row.year].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  async function enter(user) {
    setChanges(await request('entries'))
    setAccount(user)
    fail('')
  }
  function expire() {
    edit(null)
    setAccount(null)
    setChanges([])
    setQuery('')
    notify('')
  }
  useEffect(() => {
    document.title = 'Portfolio dashboard · Aboubaker Tounli'
    request('session').then(enter).catch(err => {
      if (err.status !== 401) fail(err.message)
      setAccount(null)
    })
  }, [])
  async function logout() {
    try {
      await request('logout', 'POST')
      expire()
    } catch (err) { fail(err.message) }
  }
  function finish(entries, message) {
    setChanges(entries)
    edit(null)
    setQuery('')
    notify(message)
  }
  return (
    <main className="db">
      <div className="db-bar">
        <div className="db-brand"><img src="/mark.svg" alt="" /> Portfolio <span>/</span> Dashboard</div>
        <div className="db-actions">
          <a href={'/#' + sections[kind][1]} target="_blank" rel="noreferrer">View portfolio <ArrowUpRight size={17} /></a>
          {account && <button onClick={logout} aria-label="Sign out"><LogOut size={17} /> <span>Sign out</span></button>}
        </div>
      </div>
      {problem && <p role="alert">{problem}</p>}
      {account === undefined ? <p role="status">Loading…</p> : !account ? <SignIn enter={enter} /> : (
        <section className="db-library">
          <div className="db-title">
            <div>
              <div className="db-kicker">{account.email}</div>
              <h1>Portfolio<span>.</span></h1>
            </div>
            <button className="db-primary" onClick={() => edit({ kind })}><Plus size={19} /> Add {kind}</button>
          </div>
          <div className="db-tabs">
            {Object.entries(sections).map(([key, [label]]) =>
              <button key={key} aria-pressed={kind === key} onClick={() => {setKind(key); setQuery(''); notify('')}}>
                {label} <span>{rows.filter(row => row.kind === key).length}</span>
              </button>)}
          </div>
          <div className="db-tools">
            <label><Search size={18} /><input type="search" placeholder={'Search ' + sections[kind][0].toLowerCase()}
              aria-label="Search entries" value={query} onChange={e => setQuery(e.target.value)} /></label>
            {message && <div role="status"><Check size={16} /> {message}</div>}
          </div>
          <div className="db-table">
            {filtered.map(row => (
              <button className="db-row" key={row.id} onClick={() => edit({ ...row, edited: changes.some(c => c.id === row.id) })}>
                <span className="db-thumbnail">
                  {kind === 'project' ? <img src={projects.find(p => p.id === row.id).cover} alt="" /> :
                    kind === 'publication' ? <FileText /> : <BriefcaseBusiness />}
                </span>
                <span className="db-name">{row.title}<span>{row.company || row.field || (row.url ? 'External link' : row.asset?.endsWith('.pdf') ? 'PDF' : 'Word document')}</span></span>
                <span className="db-date">{row.year}</span>
                <span className="db-edit"><Pencil size={16} /> <span>Edit</span></span>
              </button>
            ))}
            {!filtered.length && <p>No matching entries.</p>}
          </div>
          {item && <Editor {...{item, projects, finish, expire, request}} close={() => edit(null)} />}
        </section>
      )}
    </main>
  )
}

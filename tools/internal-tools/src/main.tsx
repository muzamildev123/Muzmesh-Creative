import { createRoot } from 'react-dom/client'
import { useEffect, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import '@fontsource-variable/inter-tight'
import '@fontsource-variable/jetbrains-mono'
import './styles.css'
import { salesPath } from './sales/destination'
import { Hub } from './Hub'
import { demo, kinds, listEntries, saveEntry, statuses, tools } from './workspace'
import type { Draft, Entry, ToolId } from './workspace'

type View = 'home' | ToolId
const message = (error: unknown) => error instanceof Error
  ? error.message
  : 'The workspace could not complete that request. Try again.'

function legacyToolPath() {
  const previous = new URLSearchParams(location.search).get('next')
  if (location.hash === '#work' || (!location.hash && previous === 'goals')) return '/goals/'
  if (location.hash === '#sales' || (!location.hash && previous === 'sales')) return salesPath
  if (location.hash === '#calendar' || (!location.hash && previous === 'calendar')) return '/calendar/'
}

function readView(): View {
  const target = location.hash.slice(1)
  return tools.find(tool => tool.id === target)?.id ?? 'home'
}

function Heading({ label, title, children }: { label: string; title: ReactNode; children?: ReactNode }) {
  return <div className="intro">
    <div><span className="mm-label">{label}</span><h1 className="mm-display">{title}</h1></div>
    {children}
  </div>
}

function Editor({ tool, original, close, saved }: { tool: ToolId; original?: Entry; close: () => void; saved: (entry: Entry) => void }) {
  const [draft, setDraft] = useState<Draft>(original ? {
    tool, kind: original.kind, title: original.title, status: original.status, owner: original.owner, due_on: original.due_on, notes: original.notes,
  } : { tool, kind: kinds[tool][0], title: '', status: statuses[tool][0], owner: '', due_on: null, notes: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  function change<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft(previous => ({ ...previous, [key]: value }))
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    if (!draft.title.trim()) { setError('Enter a title.'); return }
    setBusy(true)
    setError('')
    try {
      const entry = await saveEntry({ ...draft, title: draft.title.trim(), owner: draft.owner.trim(), notes: draft.notes.trim() }, original)
      saved(entry)
    } catch (error) {
      setError(message(error))
    } finally {
      setBusy(false)
    }
  }

  return <form className="mm-panel editor" onSubmit={submit}>
    <div><span className="mm-label">{original ? 'Edit item' : 'New item'}</span>
      <label className="field">Title<input className="mm-input" autoFocus required maxLength={240} value={draft.title} onChange={e => change('title', e.target.value)} /></label></div>
    <div className="fields">
      {kinds[tool].length > 1 && <label className="field">Type<select className="mm-select" value={draft.kind} onChange={e => change('kind', e.target.value)}>{kinds[tool].map(kind => <option key={kind}>{kind}</option>)}</select></label>}
      <label className="field">Status<select className="mm-select" value={draft.status} onChange={e => change('status', e.target.value)}>{statuses[tool].map(status => <option key={status}>{status}</option>)}</select></label>
      <label className="field">Owner<input className="mm-input" maxLength={120} value={draft.owner} onChange={e => change('owner', e.target.value)} /></label>
      {tool !== 'log' && <label className="field">{tool === 'sales' ? 'Follow-up date' : tool === 'calendar' ? 'Publish date' : 'Due date'}
        <input className="mm-input" type="date" value={draft.due_on ?? ''} onChange={e => change('due_on', e.target.value || null)} />
      </label>}
    </div>
    <label className="field">Notes<textarea className="mm-input" rows={4} maxLength={16000} value={draft.notes} onChange={e => change('notes', e.target.value)} /></label>
    {error && <p className="mm-error" role="alert">{error}</p>}
    <div className="actions"><button className="mm-btn is-primary" disabled={busy}>{busy ? 'Saving…' : 'Save item'}</button>
      <button type="button" className="mm-btn is-ghost" disabled={busy} onClick={close}>Cancel</button></div>
  </form>
}

function Workspace({ view }: { view: ToolId }) {
  const [entries, setEntries] = useState<Entry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refresh, setRefresh] = useState(0)
  const [savedStatus, setSavedStatus] = useState('')
  const [editing, setEditing] = useState<Entry | 'new' | null>(null)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('')

  useEffect(() => {
    let active = true
    listEntries().then(rows => {
      if (active) { setEntries(rows); setError(''); setLoading(false) }
    }).catch(error => {
      if (active) { setError(message(error)); setLoading(false) }
    })
    return () => { active = false }
  }, [refresh])

  const tool = tools.find(tool => tool.id === view)!
  const rows = entries.filter(entry => entry.tool === view
    && (!filter || entry.status === filter)
    && [entry.title, entry.notes, entry.owner].some(text => text.toLowerCase().includes(search.trim().toLowerCase())))
  const canEdit = !loading && !error
  return <main className="mm-container page">
    <Heading label={tool.title} title={<><span className="mm-dim">Workspace.</span><br/>{tool.title}.</>}>
      {canEdit && !editing && <button className="mm-btn is-primary" onClick={() => { setSavedStatus(''); setEditing('new') }}>{tool.action}</button>}
    </Heading>
    {editing && <Editor tool={view} original={editing === 'new' ? undefined : editing}
      close={() => setEditing(null)}
      saved={entry => { setEntries(previous => [entry, ...previous.filter(row => row.id !== entry.id)]); setEditing(null); setSavedStatus('Item saved.') }} />}
    <p className="save-status mm-small" role="status">{savedStatus}</p>
    {loading && <p role="status">Loading records…</p>}
    {error && <div><p className="mm-error" role="alert">{error}</p>
      <button className="mm-btn is-ghost" onClick={() => { setLoading(true); setError(''); setRefresh(refresh + 1) }}>Try again</button></div>}
    {canEdit && <section aria-label={tool.title + ' records'}>
      <div className="filters">
        <label className="field">Search<input className="mm-input" type="search" value={search} onChange={e => setSearch(e.target.value)} /></label>
        <label className="field">Status<select className="mm-select" value={filter} onChange={e => setFilter(e.target.value)}><option value="">All statuses</option>{statuses[view].map(status => <option key={status}>{status}</option>)}</select></label>
      </div>
      <div className="records">
        {rows.length === 0 && <p className="muted">{search || filter ? 'No records match your filters.' : 'No records yet.'}</p>}
        {rows.map(entry => <article className="record" key={entry.id}>
          <div className="record-content">
            <span className="mm-micro">{entry.kind}</span>
            <h2 className="mm-h4">{entry.title}</h2>
            {entry.notes && <p>{entry.notes}</p>}
          </div>
          <div className="record-state"><span className="mm-chip">{entry.status}</span>
            {entry.owner && <span className="mm-small">{entry.owner}</span>}
            {entry.due_on && <time className="mm-data" dateTime={entry.due_on}>{entry.due_on}</time>}
          </div>
          <button className="mm-btn is-ghost is-sm" disabled={!!editing} aria-label={'Edit ' + entry.title} onClick={() => { setSavedStatus(''); setEditing(entry) }}>Edit</button>
        </article>)}
      </div>
    </section>}
  </main>
}

function PublicRecords({ view }: { view: 'sales' | 'log' }) {
  const title = view === 'sales' ? 'Sales prospects' : 'Chat log'
  return <main className="mm-container page">
    <Heading label="Public workspace" title={<><span className="mm-dim">MuzMesh Tools.</span><br/>{title}.</>} />
    <p className="muted">{view === 'sales' ? 'No prospects have been shared publicly.' : 'No chat log entries have been shared publicly.'}</p>
  </main>
}

function App() {
  const [view, setView] = useState(readView)

  useEffect(() => {
    const handle = () => {
      const path = legacyToolPath()
      if (path) { location.replace(path); return }
      setView(readView())
      window.scrollTo(0, 0)
    }
    if (legacyToolPath()) handle()
    window.addEventListener('hashchange', handle)
    return () => window.removeEventListener('hashchange', handle)
  }, [])

  if (view === 'home' || view === 'calendar') return <Hub demo={demo} />

  return <>
    <header className="topbar">
      <div className="mm-container topbar-inner">
        <a href="/" className="wordmark" aria-label="MuzMesh Tools home"><img src="/brand/muzmesh-wordmark-light.svg" alt="MuzMesh" /></a>
        <nav aria-label="Workspace">
          <a href="/">Hub</a>
          <a href="/goals/">Goals &amp; tasks</a>
          {tools.map(tool => <a key={tool.id} href={tool.id === 'calendar' ? '/calendar/' : tool.id === 'sales' ? salesPath : '#' + tool.id} aria-current={view === tool.id ? 'page' : undefined}>{tool.title}</a>)}
        </nav>
        {demo && <span className="mm-micro demo">Demo data</span>}
      </div>
    </header>
    {demo ? <Workspace key={view} view={view} /> : <PublicRecords view={view} />}
  </>
}

createRoot(document.getElementById('root')!).render(<App />)

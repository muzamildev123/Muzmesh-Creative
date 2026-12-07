import '@fontsource-variable/inter-tight'
import '@fontsource-variable/jetbrains-mono'
import { useEffect, useState, type SubmitEvent } from 'react'
import { createRoot } from 'react-dom/client'
import type { Session } from '@supabase/supabase-js'
import { demo } from '../workspace'
import { isWorkspaceMember, memberClient, readSubmissions, type Submission } from './data'
import '../styles.css'
import './submissions.css'

const timestamp = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium', timeStyle: 'short',
})

function SubmissionRow({ entry }: { entry: Submission }) {
  const [qualified, setQualified] = useState(entry.qualified_at)
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  async function qualify() {
    setSaving(true)
    setFailed(false)
    try {
      if (demo) setQualified(new Date().toISOString())
      else {
        const { data, error } = await memberClient!.rpc('qualify_website_lead', { lead_id: entry.id })
        if (error) throw error
        setQualified(data)
      }
    } catch { setFailed(true) } finally { setSaving(false) }
  }
  const fields = [
    ...(['first', 'latest'] as const).flatMap(touch =>
      Object.entries(entry.attribution?.[touch] ?? {}).map(([key, value]) => [touch + ' ' + key, value])),
    ['CTA placement', entry.attribution?.placement],
    ['Email', entry.email],
    ['Website', entry.website],
    ['Industry', entry.industry],
    ['Budget', entry.budget],
    ['Timeline', entry.timeline],
    ['Services requested', entry.needs.join(', ')],
    ['What they’re building', entry.building],
    ['Message', entry.message],
  ]
  return <details className="submission">
    <summary>
      <div className="submission-identity">
        <span className="mm-micro">{entry.form === 'booking' ? 'Booked call' : (entry.form === 'contact' || entry.source === '/contact') ? 'Contact form' : 'Launch brief'}</span>
        <span className="mm-h4">{entry.company || entry.name}</span>
        <span className="mm-small muted">{entry.name}</span>
      </div>
      <time className="mm-data muted" dateTime={entry.created_at}>{timestamp.format(new Date(entry.created_at))}</time>
    </summary>
    <dl className="submission-fields">
      {fields.filter(([, value]) => value).map(([label, value]) =>
        <div key={label}><dt className="mm-micro">{label}</dt><dd>{value}</dd></div>
      )}
    </dl>
    {qualified ? <p role="status">Qualified · {timestamp.format(new Date(qualified))}</p>
      : <button type="button" className="mm-btn is-ghost is-sm" disabled={saving} onClick={qualify}>Mark qualified</button>}
    {failed && <p role="alert">Couldn’t save qualification. Try again.</p>}
  </details>
}

function Inbox() {
  const [entries, setEntries] = useState<Submission[]>([])
  const [before, setBefore] = useState<Submission | null>(null)
  const [more, setMore] = useState(false)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [reload, setReload] = useState(0)

  useEffect(() => {
    let active = true
    setStatus('loading')
    void readSubmissions(before).then(page => {
      if (!active) return
      setEntries(current => before ? [...current, ...page.rows] : page.rows)
      setMore(page.more)
      setStatus('ready')
    }).catch(() => { if (active) setStatus('error') })
    return () => { active = false }
  }, [before, reload])

  return <section aria-labelledby="submission-list-heading" aria-busy={status === 'loading'}>
    <h2 id="submission-list-heading" className="mm-label">Received</h2>
    {entries.map(entry => <SubmissionRow entry={entry} key={entry.id} />)}
    {status === 'loading' && <p className="muted" role="status">Loading submissions…</p>}
    {status === 'ready' && entries.length === 0 && <p className="muted">No website submissions yet.</p>}
    {status === 'error' && <div className="submissions-actions">
      <p className="mm-error" role="alert">Couldn’t load submissions.</p>
      <button className="mm-btn is-ghost is-sm" type="button" onClick={() => setReload(current => current + 1)}>Try again</button>
    </div>}
    {status === 'ready' && more && <button className="mm-btn is-ghost" type="button" onClick={() => setBefore(entries.at(-1) ?? null)}>Load older submissions</button>}
  </section>
}

function MemberInbox({ userId }: { userId: string }) {
  const [access, setAccess] = useState<'checking' | 'allowed' | 'denied' | 'error'>('checking')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    setAccess('checking')
    void isWorkspaceMember(userId).then(allowed => {
      if (active) setAccess(allowed ? 'allowed' : 'denied')
    }).catch(() => { if (active) setAccess('error') })
    return () => { active = false }
  }, [userId, attempt])

  if (access === 'allowed') return <Inbox />
  if (access === 'denied') return <p role="alert">This account does not have MuzMesh workspace access.</p>
  if (access === 'error') return <div className="submissions-actions">
    <p className="mm-error" role="alert">Couldn’t verify workspace access.</p>
    <button className="mm-btn is-ghost is-sm" type="button" onClick={() => setAttempt(value => value + 1)}>Try again</button>
  </div>
  return <p className="muted" role="status">Checking workspace access…</p>
}

function SignIn() {
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  async function sendLink(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (status === 'sending') return
    const email = String(new FormData(event.currentTarget).get('email') ?? '').trim()
    setStatus('sending')
    try {
      const { error } = await memberClient!.auth.signInWithOtp({
        email,
        options: { shouldCreateUser: false, emailRedirectTo: new URL('/website-submissions/', location.origin).href },
      })
      if (error) throw error
      setStatus('sent')
    } catch {
      setStatus('error')
    }
  }

  return <form className="mm-panel editor submission-sign-in" method="post" onSubmit={sendLink}>
    <h2 className="mm-label">Workspace sign-in</h2>
    <label className="field">Workspace email
      <input className="mm-input" name="email" type="email" autoComplete="email" required />
    </label>
    <button className="mm-btn is-primary" type="submit" disabled={status === 'sending'}>
      {status === 'sending' ? 'Sending…' : 'Send a sign-in link'}
    </button>
    {status === 'sent' && <p role="status">Open the sign-in link in your email.</p>}
    {status === 'error' && <p className="mm-error" role="alert">Couldn’t send a link. Check your workspace email and try again.</p>}
  </form>
}

function App() {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [signOutError, setSignOutError] = useState(false)
  useEffect(() => {
    if (!memberClient) return
    const { data: { subscription } } = memberClient.auth.onAuthStateChange((_event, next) => setSession(next))
    return () => subscription.unsubscribe()
  }, [])


  async function signOut() {
    setSignOutError(false)
    try {
      const { error } = await memberClient!.auth.signOut({ scope: 'local' })
      if (error) throw error
      setSession(null)
    } catch {
      setSignOutError(true)
    }
  }

  return <>
    <header className="topbar">
      <div className="mm-container topbar-inner">
        <a href="/" className="wordmark" aria-label="MuzMesh Tools home">
          <img src="/brand/muzmesh-wordmark-light.svg" alt="MuzMesh" />
        </a>
        <nav aria-label="Workspace"><a href="/">Tools Hub</a></nav>
        {demo && <span className="mm-micro demo">Demo data</span>}
        {session && <button className="mm-btn is-ghost is-sm" type="button"
          onClick={signOut}>Sign out</button>}
      </div>
    </header>
    <main className="mm-container page">
      <div className="intro">
        <div>
          <span className="mm-label">Website inbox</span>
          <h1 className="mm-h2"><span className="mm-dim">Website</span> submissions</h1>
        </div>
      </div>
      {signOutError && <p className="mm-error" role="alert">Couldn’t sign out. Try again.</p>}
      {demo ? <Inbox /> : !memberClient ? <p role="alert">Website submissions are unavailable.</p>
        : session === undefined ? <p className="muted" role="status">Checking sign-in…</p>
        : session ? <MemberInbox key={session.user.id} userId={session.user.id} /> : <SignIn />}
    </main>
  </>
}

createRoot(document.getElementById('root')!).render(<App />)

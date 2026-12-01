import { useEffect, useRef, useState } from 'react'
import './hub.css'

const cards = [
  {
    name: 'Content Calendar',
    icon: 'calendar',
    summary: 'Plan LinkedIn and X posts, from first ideas to publishing dates.',
    features: [
      'Schedule ideas in the month or list view',
      'Plan a day by channel and goal',
      'Create posts with six templates and a brand check',
      'Preview images and export PNGs',
    ],
    meta: [['Channels', 'LinkedIn and X'], ['Views', 'Month and list']],
    href: '/calendar/',
    action: 'Open the calendar',
  },
  {
    name: 'Sanity Studio',
    icon: 'studio',
    summary: 'Edit the website: homepage copy, blog posts and case studies.',
    features: [
      'Change homepage sections without touching code',
      'Write and edit blog posts and case studies',
      'Preview website edits in Studio',
      'Publish approved changes from Studio',
    ],
    meta: [['Site', 'muzmeshcreative.com'], ['Sign in', 'Sanity account']],
    href: 'https://muzmesh.sanity.studio/',
    action: 'Open Sanity Studio',
  },
  {
    name: 'Sales Prospects',
    icon: 'pipeline',
    summary: 'Track leads from the first message to a signed project.',
    features: [
      'Track each prospect’s stage, from To contact to Won',
      'Keep the owner and follow-up date on each record',
      'Record conversations and next steps in notes',
      'Search leads and filter them by stage',
    ],
    meta: [['Records', 'Prospects'], ['Follow-up', 'By date']],
    href: '#sales',
    action: 'Open sales prospects',
  },
  {
    name: 'Goals & Tasks',
    icon: 'target',
    summary: 'See what the studio is working toward and who owns the next step.',
    features: [
      'Track monthly goals and weekly milestones',
      'Plan the day by category or by person',
      'Move tasks on the board and edit them in the details panel',
      'Filter tasks by owner, category and status',
    ],
    meta: [['Records', 'Goals, milestones and tasks'], ['Edit in', 'Workspace']],
    href: '/goals/',
    action: 'Open goals and tasks',
  },
] as const

const references = [
  { name: 'Brand guideline', note: 'Colours, type, logo and voice (v2)', href: 'https://claude.ai/artifact/NK3Tfrv2J1CZfGvVgevsRV' },
  { name: 'Repository', note: 'Website and Studio source on GitHub', href: 'https://github.com/muzamildev123/Muzmesh-Creative' },
]

// The original tool and action artwork from the MuzMesh Tools Hub.
const icons = {
  calendar: <>
    <rect x="3.5" y="5" width="17" height="15" rx="2" />
    <path d="M3.5 9.5h17M8 3v4M16 3v4M8 13.5h2M14 13.5h2M8 16.5h2" />
  </>,
  studio: <>
    <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
    <path d="M3.5 8.5h17M8 12.5h8M8 15.5h5" />
  </>,
  pipeline: <path d="M4 6h16M6 12h12M9 18h6" />,
  target: <>
    <circle cx="12" cy="12" r="8" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="12" cy="12" r=".6" />
  </>,
  plus: <path d="M12 5v14M5 12h14" />,
  open: <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />,
  copy: <>
    <rect x="8" y="8" width="12" height="12" rx="2" />
    <path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" />
  </>,
  arrow: <path d="M7 17 17 7M8 7h9v9" />,
}

function Icon({ name }: { name: keyof typeof icons }) {
  return <svg className="hub-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">{icons[name]}</svg>
}

function ToolCard({ card, primary, demo }: { card: typeof cards[number]; primary: boolean; demo: boolean }) {
  const [copyFallback, setCopyFallback] = useState('')
  const [copied, setCopied] = useState(false)
  const fallbackInput = useRef<HTMLInputElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const internal = card.href.startsWith('#') || card.href.startsWith('/')

  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => {
    if (!copyFallback) return
    fallbackInput.current?.focus()
    fallbackInput.current?.select()
  }, [copyFallback])

  async function copyLink() {
    const url = new URL(card.href, window.location.href).href
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setCopied(false), 2200)
    } catch {
      setCopyFallback(url)
    }
  }

  const data = demo ? ['Data', 'Demo data']
    : card.href === '/goals/' ? ['Edit tasks', 'Team code'] : ['Access', 'Team sign-in']
  const metadata = internal ? [...card.meta, data] : card.meta
  return <article className="hub-card">
    <div className="hub-card-top">
      <span className="hub-glyph"><Icon name={card.icon} /></span>
      <span className={'hub-pill mm-micro' + (internal && demo ? ' is-preview' : ' is-live')}>
        {internal && demo ? 'Preview' : 'Live'}
      </span>
    </div>
    <div className="hub-card-name">
      <h3 className="mm-h4">{card.name}</h3>
      <p>{card.summary}</p>
    </div>
    <ul className="hub-features">
      {card.features.map(feature => <li key={feature}>{feature}</li>)}
    </ul>
    <div className="hub-card-foot">
      <div className="hub-card-meta mm-micro">
        {metadata.map(([label, value]) => <span key={label}>{label} <strong>{value}</strong></span>)}
      </div>
      <div className="hub-actions">
        <a className={'mm-btn hub-button ' + (primary ? 'is-primary' : 'is-ghost')} href={card.href} target="_blank" rel="noopener noreferrer">
          <Icon name="open" />{card.action}
        </a>
        {copyFallback
          ? <input className="hub-copy-input" ref={fallbackInput} aria-label={'Link to ' + card.name} readOnly value={copyFallback} />
          : <button className="mm-btn hub-button is-ghost" type="button" onClick={copyLink} aria-label={'Copy link to ' + card.name}>
            <Icon name="copy" /><span aria-live="polite">{copied ? 'Link copied' : 'Copy link'}</span>
          </button>}
      </div>
    </div>
  </article>
}

export function Hub({ demo, signOut }: { demo: boolean; signOut?: () => void }) {
  const today = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date())
  return <div className="hub">
    <div className="hub-wrap">
      <header className="hub-header">
        <div className="hub-brand">
          <img src="/brand/muzmesh-wordmark-light.svg" alt="MuzMesh" />
          <span className="hub-divider" aria-hidden="true" />
          <span className="mm-micro">Internal tools</span>
        </div>
        <div className="hub-status mm-micro mm-num">
          <span><i className="hub-live-dot" aria-hidden="true" />{demo ? '1 live' : '4 live'}</span>
          <span>{demo ? '3 previews' : '0 planned'}</span>
          <span>{today}</span>
        </div>
      </header>
      <main className="hub-main">
        <section className="hub-intro">
          <span className="mm-label">Studio workbench</span>
          <h1 className="mm-h2"><span className="hub-dim">Everything we run the studio with.</span> One place to open it<span className="hub-stop">.</span></h1>
          <p className="mm-lead">Every MuzMesh tool lives on this page. Pick one and it opens in a new tab{demo ? ' with demo data for review' : ''}.</p>
        </section>
        <section className="hub-section" aria-labelledby="hub-tools-heading">
          <div className="hub-section-head">
            <h2 className="mm-label" id="hub-tools-heading">Tools</h2>
            <span className="mm-data">{cards.length} tools</span>
          </div>
          <div className="hub-grid">
            {cards.map((card, index) => <ToolCard key={card.name} card={card} primary={index === 0} demo={demo} />)}
            <article className="hub-card hub-slot">
              <div className="hub-card-top">
                <span className="hub-glyph"><Icon name="plus" /></span>
                <span className="hub-pill mm-micro">Open slot</span>
              </div>
              <div className="hub-card-name">
                <h3 className="mm-h4">Next tool</h3>
                <p>Proposals, invoices, client reports or anything else we do by hand every week.</p>
              </div>
              <p className="hub-slot-note">Use the Chat log to record ideas for the next tool.</p>
            </article>
          </div>
        </section>
        <section className="hub-section" aria-labelledby="hub-reference-heading">
          <h2 className="mm-label" id="hub-reference-heading">Reference</h2>
          <div className="hub-refs">
            {references.map(reference => <a className="hub-ref" key={reference.name} href={reference.href} target="_blank" rel="noopener noreferrer">
              <strong>{reference.name}</strong><span>{reference.note}</span><Icon name="arrow" />
            </a>)}
          </div>
        </section>
      </main>
      <footer className="hub-footer">
        <span>MuzMesh Creative · designed by people</span>
        <div className="hub-footer-links">
          <a href="#log">Chat log</a>
          {signOut && <button type="button" onClick={signOut}>Sign out</button>}
          <span className="mm-micro">Brand v2</span>
        </div>
      </footer>
    </div>
  </div>
}

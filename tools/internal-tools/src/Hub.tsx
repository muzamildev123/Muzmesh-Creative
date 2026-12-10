import { useEffect, useRef, useState } from 'react'
import { salesPath } from './sales/destination'
import './hub.css'

type ToolDestination = {
  name: string
  href: string
  action: string
  primary?: boolean
}

type ToolCardDetails = ToolDestination & {
  icon: keyof typeof icons
  summary: string
  features: string[]
  meta: [string, string][]
  secondaryLink?: ToolDestination
  teamOnly?: boolean
}

const cards: ToolCardDetails[] = [
  {
    name: 'Content Calendar',
    icon: 'calendar',
    summary: 'See the studio’s LinkedIn and X schedule.',
    features: [
      'Browse posts by month or as a list',
      'See each day’s schedule by channel',
      'Edit and save public posts',
    ],
    meta: [['Channels', 'LinkedIn and X'], ['Views', 'Month and list']],
    href: '/calendar/',
    action: 'Open the calendar',
  },
  {
    name: 'MuzMesh website',
    icon: 'studio',
    summary: 'Browse the studio’s work and services, or sign in to Sanity to edit the site.',
    features: [],
    meta: [],
    href: 'https://muzmeshcreative.com/',
    action: 'View website',
    secondaryLink: {
      name: 'Sanity Studio',
      href: 'https://muzmesh.sanity.studio/',
      action: 'Edit in Sanity',
      primary: true,
    },
  },
  {
    name: 'Sales Prospects',
    icon: 'pipeline',
    summary: 'Review the studio’s sales pipeline and follow-ups.',
    features: [],
    meta: [['Records', 'Sales prospects']],
    href: salesPath,
    action: 'Open sales prospects',
  },
  {
    name: 'Website Submissions',
    icon: 'pipeline',
    summary: 'Read enquiries from the homepage launch brief and contact form.',
    features: [],
    meta: [],
    href: 'https://muzmesh-website-inbox.vercel.app/website-submissions/',
    action: 'Open website submissions',
    teamOnly: true,
  },
  {
    name: 'Goals & Tasks',
    icon: 'target',
    summary: 'See what the studio is working toward and who owns the next step.',
    features: [
      'Track monthly goals and weekly milestones',
      'See the daily plan by category or by person',
      'Filter tasks by owner, category and status',
    ],
    meta: [['Records', 'Goals, milestones and tasks']],
    href: '/goals/',
    action: 'Open goals and tasks',
  },
]

const references = [
  { name: 'Brand guideline', note: 'Colours, type, logo and voice (v2)', href: '/brand-guideline/' },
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
  next: <path d="M4.5 12h14.25M12.75 5.25 19.5 12l-6.75 6.75" />,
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

function isInternalTool(href: string) {
  return href.startsWith('#') || (href.startsWith('/') && !href.startsWith('//'))
}

function externalLinkProps(href: string) {
  return isInternalTool(href) ? undefined : { target: '_blank', rel: 'noopener noreferrer' }
}

function ToolLink({ destination }: { destination: ToolDestination }) {
  return <a className={'mm-btn hub-button ' + (destination.primary ? 'is-primary' : 'is-ghost')} href={destination.href} {...externalLinkProps(destination.href)}>
    <Icon name={isInternalTool(destination.href) ? 'next' : 'open'} />{destination.action}
  </a>
}

function ToolActions({ destination }: { destination: ToolDestination }) {
  const [copyFallback, setCopyFallback] = useState('')
  const [copied, setCopied] = useState(false)
  const fallbackInput = useRef<HTMLInputElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => {
    if (!copyFallback) return
    fallbackInput.current?.focus()
    fallbackInput.current?.select()
  }, [copyFallback])

  async function copyLink() {
    const url = new URL(destination.href, window.location.href).href
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setCopied(false), 2200)
    } catch {
      setCopyFallback(url)
    }
  }

  const copyLabel = 'Copy link to ' + destination.name
  return <div className="hub-actions">
    <ToolLink destination={destination} />
    {copyFallback
      ? <input className="hub-copy-input" ref={fallbackInput} aria-label={'Link to ' + destination.name} readOnly value={copyFallback} />
      : <button className="mm-btn hub-button is-ghost" type="button" onClick={copyLink} aria-label={copyLabel}>
        <Icon name="copy" />
        <span aria-live="polite">{copied ? 'Link copied' : 'Copy link'}</span>
      </button>}
  </div>
}

function ToolCard({ card, demo }: { card: ToolCardDetails; demo: boolean }) {
  const internal = isInternalTool(card.href)
  const data = demo ? ['Data', 'Demo data'] : ['Access', card.href === '/calendar/' ? 'Public editing' : card.teamOnly || card.href === salesPath ? 'Team sign-in' : 'Public view']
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
    {card.features.length > 0 && <ul className="hub-features">
      {card.features.map(feature => <li key={feature}>{feature}</li>)}
    </ul>}
    <div className="hub-card-foot">
      {metadata.length > 0 && <div className="hub-card-meta mm-micro">
        {metadata.map(([label, value]) => <span key={label}>{label} <strong>{value}</strong></span>)}
      </div>}
      {card.secondaryLink
        ? <div className="hub-actions hub-website-actions">
          <ToolLink destination={card} />
          <ToolLink destination={card.secondaryLink} />
        </div>
        : <ToolActions destination={card} />}
    </div>
  </article>
}

export function Hub({ demo }: { demo: boolean }) {
  const previewCount = demo ? cards.filter(card => isInternalTool(card.href)).length : 0
  const today = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date())
  return <div className="hub">
    <div className="hub-wrap">
      <header className="hub-header">
        <div className="hub-brand">
          <img src="/brand/muzmesh-wordmark-light.svg" alt="MuzMesh" />
          <span className="hub-divider" aria-hidden="true" />
          <span className="mm-micro">Studio tools</span>
        </div>
        <div className="hub-status mm-micro mm-num">
          <span><i className="hub-live-dot" aria-hidden="true" />{cards.length - previewCount} live</span>
          <span>{demo ? `${previewCount} previews` : '0 planned'}</span>
          <span>{today}</span>
        </div>
      </header>
      <main className="hub-main">
        <section className="hub-intro">
          <span className="mm-label">Studio workbench</span>
          <h1 className="mm-h2"><span className="hub-dim">Everything we run the studio with.</span> One place to open it<span className="hub-stop">.</span></h1>
          {demo && <p className="mm-lead">Preview the tools with demo data.</p>}
        </section>
        <section className="hub-section" aria-labelledby="hub-tools-heading">
          <div className="hub-section-head">
            <h2 className="mm-label" id="hub-tools-heading">Tools</h2>
            <span className="mm-data">{cards.length} tools</span>
          </div>
          <div className="hub-grid">
            {cards.map(card => <ToolCard key={card.name} card={card} demo={demo} />)}
            <article className="hub-card hub-slot">
              <div className="hub-card-top">
                <span className="hub-glyph"><Icon name="plus" /></span>
                <span className="hub-pill mm-micro">Open slot</span>
              </div>
              <div className="hub-card-name">
                <h3 className="mm-h4">Next tool</h3>
                <p>Proposals, invoices, client reports or anything else we do by hand every week.</p>
              </div>
            </article>
          </div>
        </section>
        <section className="hub-section" aria-labelledby="hub-reference-heading">
          <h2 className="mm-label" id="hub-reference-heading">Reference</h2>
          <div className="hub-refs">
            {references.map(reference => <a className="hub-ref" key={reference.name} href={reference.href} {...externalLinkProps(reference.href)}>
              <strong>{reference.name}</strong><span>{reference.note}</span><Icon name={isInternalTool(reference.href) ? 'next' : 'arrow'} />
            </a>)}
          </div>
        </section>
      </main>
      <footer className="hub-footer">
        <span>MuzMesh Creative · AI-assisted, built on brand</span>
        <div className="hub-footer-links">
          <a href="#log">Chat log</a>
          <span className="mm-micro">Brand v2</span>
        </div>
      </footer>
    </div>
  </div>
}

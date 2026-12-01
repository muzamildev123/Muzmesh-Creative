import { createClient } from '@supabase/supabase-js'
import { demo } from '../workspace'

export { demo }
const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
export const client = !demo && url && key ? createClient(url, key, {
  auth: { storage: sessionStorage, storageKey: 'muzmesh-sales-session', detectSessionInUrl: false },
}) : null

export const storageKey = 'muzmesh-sales-demo-v1'

const demoLeads = [
  { name: 'Alder Field Studio', domain: 'alder-field', rel: 'Past client', next: 'Ask how they qualify enquiries for the spring launch.', context: 'This fictional studio is preparing a spring launch. It wants to collect the right information from each enquiry without making the form longer. The next conversation should confirm who reviews submissions and when they follow up.' },
  { name: 'Brookline Works', domain: 'brookline-works', rel: 'Past client', next: 'Check when they plan to publish the new studio site.' },
  { name: 'Common Thread Lab', domain: 'common-thread', rel: 'Past client', next: 'Ask which part of the booking process needs attention first.' },
  { name: 'Dawnline Design', domain: 'dawnline-design', rel: 'Current project', next: 'Review the launch checklist together.' },
  { name: 'Elm Harbor Press', domain: 'elm-harbor', next: 'Find the person who manages subscriptions.' },
  { name: 'Fable Yard', domain: 'fable-yard', next: 'Confirm the audience for the new product page.' },
  { name: 'Glass Fern Workshop', domain: 'glass-fern', next: 'Review the project catalogue.' },
  { name: 'Hilltop Paper Co.', domain: 'hilltop-paper', next: 'Ask about their upcoming edition.' },
  { name: 'Ink Grove', domain: 'ink-grove', next: 'Check how they handle sample requests.' },
].map(({ name, domain, rel, next, context }, index) => ({
  id: `demo-${index + 1}`,
  name,
  site: `https://${domain}.example`,
  email: index < 3 ? `hello@${domain}.example` : '',
  social: '',
  status: 'To contact',
  type: rel ? 'Potential lead' : 'Possible lead',
  rel: rel || 'No prior client work',
  context: context || 'Fictional prospect for reviewing the sales workspace.',
  next,
  notes: '',
  last: '',
  follow: '',
  pick: false,
  ans: {},
  draft: index < 3 ? {
    subject: `A question for ${name}`,
    body: `Hi ${name} team,\n\nCould we find fifteen minutes to talk about your plans for the site? I’d like to hear what you’re working on and see where we can help.\n\nThanks,\nMuzMesh Creative`,
  } : undefined,
}))

function readDemo() {
  const saved = localStorage.getItem(storageKey)
  const leads = saved === null ? demoLeads : JSON.parse(saved)
  if (!Array.isArray(leads)) throw new Error('The saved leads are invalid.')
  return leads
}

function writeDemo(leads) {
  localStorage.setItem(storageKey, JSON.stringify(leads))
}


const fields = 'id,title,status,due_on,updated_at,sales_details'
const prospects = () => {
  if (!client) throw new Error('Sales Prospects is unavailable.')
  return client.from('workspace_entries')
}

function https(value) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' ? url.href : ''
  } catch {
    return ''
  }
}

function fromRow(row) {
  const details = row.sales_details
  const get = field => typeof details[field] === 'string' ? details[field] : ''
  const draft = details.draft
  const allowedAnswers = ['Yes', 'No', 'Not sure']
  const answer = question => allowedAnswers.includes(details.ans?.[question]) ? details.ans[question] : ''
  return {
    id: row.id,
    name: row.title,
    status: row.status,
    follow: row.due_on || '',
    version: row.updated_at,
    details,
    type: get('type'),
    rel: get('rel') || 'No prior client work',
    context: get('context'),
    next: get('next'),
    notes: get('notes'),
    email: get('email'),
    site: https(details.site),
    social: https(details.social),
    last: get('last'),
    pick: details.pick === true,
    ans: Object.fromEntries(['Clear problem', 'Decision-maker', 'Interested'].map(q => [q, answer(q)])),
    draft: typeof draft?.body === 'string' && typeof draft?.subject === 'string' ? draft : undefined,
  }
}

export async function readLeads() {
  if (demo) return readDemo()
  const result = []
  const pageSize = 200
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await prospects().select(fields).eq('tool', 'sales')
      .order('id').range(offset, offset + pageSize - 1)
    if (error) throw error
    result.push(...data.map(fromRow))
    if (data.length < pageSize) return result
  }
}

export async function patchLead(lead, changes) {
  if (demo) {
    const rows = readDemo()
    const current = rows.find(item => item.id === lead.id)
    if (!current) return null
    const updated = { ...current, ...changes }
    writeDemo(rows.map(item => item.id === lead.id ? updated : item))
    return updated
  }
  const { status, follow, ...details } = changes
  const patch = {
    ...(status !== undefined && { status }),
    ...(follow !== undefined && { due_on: follow || null }),
    ...(Object.keys(details).length && { sales_details: { ...lead.details, ...details } }),
  }
  const { data, error } = await prospects().update(patch).eq('tool', 'sales')
    .eq('id', lead.id).eq('updated_at', lead.version).select(fields).maybeSingle()
  if (error) throw error
  return data ? fromRow(data) : null
}

export async function createLead(lead) {
  if (demo) {
    writeDemo([lead, ...readDemo()])
    return lead
  }
  const { id, name: title, status, follow, ...sales_details } = lead
  const { data, error } = await prospects().insert({
    tool: 'sales', kind: 'Prospect', title, status, due_on: follow || null, sales_details,
  }).select(fields).single()
  if (error) throw error
  return fromRow(data)
}

export async function deleteLead(lead) {
  if (demo) {
    writeDemo(readDemo().filter(item => item.id !== lead.id))
    return true
  }
  const { data, error } = await prospects().delete().eq('tool', 'sales')
    .eq('id', lead.id).eq('updated_at', lead.version).select('id').maybeSingle()
  if (error) throw error
  return Boolean(data)
}

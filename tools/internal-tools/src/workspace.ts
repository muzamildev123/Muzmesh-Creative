import { createClient } from '@supabase/supabase-js'

export const tools = [
  { id: 'sales', title: 'Sales prospects', action: 'Add prospect' },
  { id: 'calendar', title: 'Content calendar', action: 'Add post' },
  { id: 'log', title: 'Chat log', action: 'Add entry' },
] as const

export type ToolId = typeof tools[number]['id']
export const kinds = {
  sales: ['Prospect'],
  calendar: ['Post'],
  log: ['Decision', 'Handoff'],
}
export const statuses = {
  sales: ['To contact', 'Contacted', 'Replied', 'Won', 'Closed'],
  calendar: ['Idea', 'Drafting', 'Ready', 'Published'],
  log: ['Recorded'],
}

export type Entry = {
  id: string
  tool: ToolId
  kind: string
  title: string
  status: string
  owner: string
  due_on: string | null
  notes: string
  created_at: string
  updated_at: string
}
export type Draft = Omit<Entry, 'id' | 'created_at' | 'updated_at'>

const mode = import.meta.env.VITE_WORKSPACE_MODE
const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
export const demo = mode === 'demo' || (!mode && import.meta.env.DEV)
export const supabase = !demo && mode === 'team' && url && key
  ? createClient(url, key, { auth: { flowType: 'pkce' } })
  : null

const examples: Array<[ToolId, string, string, string, string, string]> = [
  ['sales', 'Prospect', 'Example Studio', 'To contact', 'Sales', 'Draft a short introduction after reviewing the site.'],
  ['sales', 'Prospect', 'Sample Works', 'Replied', 'Sales', 'Follow up when the brief is ready.'],
  ['calendar', 'Post', 'What goes into a launch checklist', 'Drafting', 'Social', 'LinkedIn company page'],
  ['calendar', 'Post', 'Three questions for the first review', 'Idea', 'Social', 'LinkedIn company page'],
  ['log', 'Decision', 'Review a fictional workspace first', 'Recorded', 'Operations', 'Use fictional records for preview and handoff.'],
]

const keyName = 'muzmesh-tools-demo-v1'
const seedTime = '2026-12-01T00:00:00.000Z'
const seed = examples.map(([tool, kind, title, status, owner, notes], index) => ({
  id: 'demo-' + index, tool, kind, title, status, owner, notes,
  due_on: null, created_at: seedTime, updated_at: seedTime,
}))

function readDemo(): Entry[] {
  const stored = localStorage.getItem(keyName)
  return stored ? JSON.parse(stored) : seed
}

export async function listEntries(): Promise<Entry[]> {
  if (demo) return [...readDemo()].sort((a, b) => b.updated_at.localeCompare(a.updated_at))
  if (!supabase) throw new Error('Workspace setup is incomplete.')
  const entries: Entry[] = []
  const pageSize = 500
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase.from('workspace_entries')
      .select('id, tool, kind, title, status, owner, due_on, notes, created_at, updated_at')
      .order('updated_at', { ascending: false }).order('id').range(offset, offset + pageSize - 1)
    if (error) throw error
    entries.push(...data as Entry[])
    if (data.length < pageSize) return entries
  }
}

export async function saveEntry(draft: Draft, original?: Entry): Promise<Entry> {
  if (demo) {
    const now = new Date().toISOString()
    const entry = { ...draft, id: original?.id ?? crypto.randomUUID(), created_at: original?.created_at ?? now, updated_at: now }
    localStorage.setItem(keyName, JSON.stringify([entry, ...readDemo().filter(row => row.id !== entry.id)]))
    return entry
  }
  if (!supabase) throw new Error('Workspace setup is incomplete.')
  const table = supabase.from('workspace_entries')
  const { tool, ...changes } = draft
  const query = original
    ? table.update(changes).eq('id', original.id).eq('updated_at', original.updated_at)
    : table.insert({ tool, ...changes })
  const { data, error } = await query.select().maybeSingle()
  if (error) throw error
  if (!data) throw new Error('This item changed. Refresh the workspace before editing it again.')
  return data as Entry
}

import { createClient } from '@supabase/supabase-js'
import { demo, supabase } from '../workspace'

export const memberClient = supabase ? createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  { auth: { storage: window.sessionStorage, storageKey: 'muzmesh-website-submissions' } },
) : null

export type Submission = {
  id: string
  attribution?: { first: Record<string,string> | null; latest: Record<string,string> | null; placement?: string } | null
  qualified_at?: string | null
  form?: string | null
  created_at: string
  source: '/contact' | '/#launch-brief'
  name: string
  email: string
  company: string | null
  website: string | null
  industry: string | null
  budget: string | null
  needs: string[]
  timeline: string | null
  message: string | null
  building: string | null
}

const fixtures: Submission[] = [
  {
    id: 'demo-launch',
    created_at: '2026-12-03T09:20:00Z',
    source: '/#launch-brief',
    name: 'Robin Avery',
    email: 'robin@sample-startup.example',
    company: 'Sample Startup',
    website: null,
    industry: null,
    budget: null,
    needs: ['Brand', 'Landing page'],
    timeline: 'This month',
    message: null,
    building: 'A scheduling tool for small studios.',
  },
  {
    id: 'demo-contact',
    created_at: '2026-12-02T15:40:00Z',
    source: '/contact',
    name: 'Morgan Hale',
    email: 'morgan@example-studio.example',
    company: 'Example Studio',
    website: 'https://example-studio.example',
    industry: 'Design',
    budget: 'Not sure yet',
    needs: ['Website'],
    timeline: 'Within 1 month',
    message: 'We need a site for our upcoming launch.',
    building: null,
  },
]

export async function isWorkspaceMember(userId: string) {
  const { data, error } = await memberClient!.from('workspace_members')
    .select('user_id').eq('user_id', userId).maybeSingle()
  if (error) throw error
  return !!data
}

const pageSize = 50

export async function readSubmissions(before: Submission | null) {
  if (demo) return { rows: fixtures, more: false }
  let request = memberClient!.from('website_leads')
    .select('id,created_at,source,form,attribution,qualified_at,name,email,company,website,industry,budget,needs,timeline,message,building')
    .order('created_at', { ascending: false }).order('id', { ascending: false })
    .limit(pageSize + 1)
  if (before) {
    const { created_at, id } = before
    request = request.or(`created_at.lt.${created_at},and(created_at.eq.${created_at},id.lt.${id})`)
  }
  const { data, error } = await request
  if (error) throw error
  const rows = data as Submission[]
  return { rows: rows.slice(0, pageSize), more: rows.length > pageSize }
}

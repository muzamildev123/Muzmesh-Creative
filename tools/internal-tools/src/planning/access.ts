import { createClient } from '@supabase/supabase-js'
import { supabase } from '../workspace'

// The shared editor uses a browser-visible, non-delivery Auth identifier.
const editorEmail = import.meta.env.VITE_PLANNING_EDITOR_EMAIL || 'planning-editor@auth.muzmeshcreative.com'
export const planningEditor = supabase ? createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  {
    auth: {
      storage: window.sessionStorage,
      storageKey: 'muzmesh-planning-editor',
      detectSessionInUrl: false,
    },
  },
) : null

export async function hasPlanningEditAccess() {
  if (!planningEditor) return false
  const { data: { session } } = await planningEditor.auth.getSession()
  if (!session) return false
  const { data } = await planningEditor.from('planning_task_editors')
    .select('can_edit_board').eq('user_id', session.user.id).maybeSingle()
  return data?.can_edit_board === true
}

export async function startPlanningEditing(password: string) {
  if (!planningEditor) throw new Error('Workspace setup is required.')
  const { error } = await planningEditor.auth.signInWithPassword({ email: editorEmail, password })
  if (error) throw error
  if (!await hasPlanningEditAccess()) {
    await planningEditor.auth.signOut({ scope: 'local' })
    throw new Error('This account cannot edit the board.')
  }
}

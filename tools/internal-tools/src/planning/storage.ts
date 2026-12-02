import { demo, supabase } from '../workspace'
import { planningEditor } from './access'

const kinds = ['goals', 'tasks', 'milestones'] as const
type Kind = typeof kinds[number]
type Fields = Record<string, string | string[] | number | null>
type PlanningRecord = { id: string; fields: Fields; notes?: string; notesTruncated?: boolean; sourceUrl?: string }
type Archive = { kind: Kind; record: PlanningRecord; archivedAt: string }
type PlanningData = Record<Kind, PlanningRecord[]> & { archive: Archive[]; people: Record<string, string> }
type Snapshot = PlanningData & { revision: number; editable?: boolean }
type Command =
  | { action: 'create'; kind: Kind; fields: Fields; week?: [string, string] }
  | { action: 'update'; id: string; fields: Fields }
  | { action: 'weekly'; id: string; firstDay: string; lastDay: string }
  | { action: 'archive'; id: string }
  | { action: 'restore'; id: string }

export const demoPeople = {
  '10000000000040008000000000000001': 'Ari Cole',
  '10000000000040008000000000000002': 'Lina Noor',
  '10000000000040008000000000000003': 'Sam Vale',
}
const storageKey = 'muzmesh-planning-v1'
const checked = '__YES__'
const unchecked = '__NO__'
const plannedFor = 'date:Planned for:start'
const due = 'date:Due:start'
const titleField = { goals: 'Goal', tasks: 'Task', milestones: 'Milestone' } as const
const dateKey = (date: Date) => [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(value => String(value).padStart(2, '0')).join('-')
const shifted = (date: Date, days: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)
const readIds = (value: Fields[string] | undefined) => Array.isArray(value) ? [...new Set(value)] : []

function demoData(): Snapshot {
  const now = new Date()
  const today = dateKey(now)
  const month = today.slice(0, 7) + '-01'
  const future = dateKey(shifted(now, 2))
  const friday = dateKey(shifted(now, 4 - ((now.getDay() + 6) % 7)))
  const fixture = (number: number, fields: Fields, notes?: string): PlanningRecord => ({
    id: '20000000000040008000' + String(number).padStart(12, '0'), fields, notes,
  })
  const [ari, lina, sam] = Object.keys(demoPeople)
  const goals = [
    fixture(1, { Goal: 'Prepare a studio preview', Area: 'Development', Status: 'On track', 'date:Month:start': month, Owner: [lina, sam] }),
    fixture(2, { Goal: 'Plan the first outreach round', Area: 'Sales', Status: 'On track', 'date:Month:start': month, Owner: [ari], Target: 6, Current: 2, Measure: 'sample leads' }),
    fixture(3, { Goal: 'Prepare the next studio posts', Area: 'Social media', Status: 'At risk', 'date:Month:start': month, Owner: [sam] }),
  ]
  const milestones = [
    fixture(4, { Milestone: 'Finish the preview checklist', Goal: [goals[0].id], Category: 'Development', [due]: friday, Weekly: checked }),
    fixture(5, { Milestone: 'Review the outreach shortlist', Goal: [goals[1].id], Category: 'Sales', [due]: today, Daily: checked, Owner: [ari] }),
    fixture(6, { Milestone: 'Finish the mobile review', Goal: [goals[0].id], Category: 'Development', [due]: today, Daily: checked, Owner: [lina] }),
    fixture(7, { Milestone: 'Choose the next post topic', Goal: [goals[2].id], Category: 'Social media', [due]: today, Daily: checked, Owner: [sam] }),
    fixture(8, { Milestone: 'Finish reviewing the sample leads', Goal: [goals[1].id], Category: 'Sales', [due]: friday }),
  ]
  const tasks = [
    fixture(9, { Task: 'Review the sample leads', Goal: [goals[1].id], Milestone: [milestones[4].id], Category: 'Sales', Status: 'Doing', Owner: [ari], [due]: today, [plannedFor]: today }, '## Review checklist\n- Read the fictional brief.\n- Record a next step for each example.'),
    fixture(10, { Task: 'Draft the first introduction', Goal: [goals[1].id], Category: 'Sales', Status: 'To do', Owner: [ari], [due]: future, [plannedFor]: today }),
    fixture(11, { Task: 'Check the layout at phone width', Goal: [goals[0].id], Milestone: [milestones[0].id], Category: 'Development', Status: 'Doing', Priority: 'High', Owner: [lina, sam], [due]: today, [plannedFor]: today }, 'Check the navigation and the task details panel on a small screen.'),
    fixture(12, { Task: 'Verify the preview links', Goal: [goals[0].id], Milestone: [milestones[0].id], Category: 'Development', Status: 'Done', Owner: [lina], [due]: today, [plannedFor]: today }),
    fixture(13, { Task: 'Check that the example notes are readable', Goal: [goals[0].id], Milestone: [milestones[0].id], Category: 'Development', Status: 'Blocked', 'Blocked by': 'Waiting for the draft notes', [due]: future }),
    fixture(14, { Task: 'Outline the first post', Goal: [goals[2].id], Category: 'Social media', Status: 'To do', Owner: [sam], [plannedFor]: today, [due]: today }),
    fixture(15, { Task: 'Review the second caption', Goal: [goals[2].id], Category: 'Social media', Status: 'To do', [due]: future, [plannedFor]: future }),
  ]
  return { revision: 0, goals, milestones, tasks, archive: [], people: demoPeople }
}

export async function readPlanning(teamMode = false): Promise<Snapshot> {
  if (demo) {
    const stored = localStorage.getItem(storageKey)
    return stored ? JSON.parse(stored) as Snapshot : demoData()
  }
  if (!supabase) throw new Error('Workspace setup is required.')
  if (teamMode) {
    if (!planningEditor) throw new Error('Workspace setup is required.')
    const { data, error } = await planningEditor.from('planning_workspace')
      .select('revision, data').eq('id', 1).single()
    if (error || !data) throw new Error('Goals & Tasks is unavailable. Check your workspace access.')
    return { ...data.data as PlanningData, revision: data.revision }
  }
  const { data, error } = await supabase.rpc('read_public_planning_board')
  if (error || !data) throw new Error('The public goals and tasks board is unavailable.')
  return data as Snapshot
}

function selectWeekly(data: PlanningData, id: string, firstDay: string, lastDay: string) {
  const week = data.milestones.filter(record => {
    const date = record.fields[due]
    return record.fields.Daily !== checked && typeof date === 'string' && date >= firstDay && date <= lastDay
  })
  if (id && !week.some(record => record.id === id)) throw new Error('That milestone is no longer available for this week.')
  for (const record of week) record.fields.Weekly = record.id === id ? checked : unchecked
}

function weekRange(day: string): [string, string] {
  const [year, month, date] = day.split('-').map(Number)
  const time = new Date(year, month - 1, date)
  const monday = shifted(time, -((time.getDay() + 6) % 7))
  return [dateKey(monday), dateKey(shifted(monday, 6))]
}

function validate(data: PlanningData, kind: Kind, record: PlanningRecord, previous?: Fields) {
  const fields = record.fields
  const title = fields[titleField[kind]]
  if (typeof title !== 'string' || !title.trim()) throw new Error('Enter a name before saving.')
  if (kind === 'tasks') {
    const day = fields[plannedFor]
    const oldOwners = readIds(previous?.Owner)
    if (typeof day === 'string' && day && (day !== previous?.[plannedFor] || day >= dateKey(new Date()))) {
      const owners = readIds(fields.Owner).filter(id => day !== previous?.[plannedFor] || !oldOwners.includes(id))
      if (day !== previous?.[plannedFor] && day < dateKey(new Date())) throw new Error('Pick today or a later day.')
      const full = owners.find(id => data.people[id] && data.tasks.filter(task => task.id !== record.id && task.fields[plannedFor] === day && readIds(task.fields.Owner).includes(id)).length >= 3)
      if (full) throw new Error(data.people[full].split(' ')[0] + ' already has three tasks planned for that day.')
    }
  }
  if (kind === 'milestones' && fields.Daily === checked) {
    if (!fields[due] || !fields.Category || fields.Weekly === checked) throw new Error('A daily goal needs a date and category.')
    if (data.milestones.some(row => row.id !== record.id && row.fields.Daily === checked && row.fields[due] === fields[due] && row.fields.Category === fields.Category)) {
      throw new Error('This category already has a goal for that day.')
    }
  }
}

function apply(source: Snapshot, command: Command, newId: string, archivedAt: string): Snapshot {
  const data = structuredClone(source)
  switch (command.action) {
    case 'create': {
      const record = { id: newId, fields: command.fields }
      validate(data, command.kind, record)
      data[command.kind].push(record)
      if (command.week) selectWeekly(data, newId, ...command.week)
      break
    }
    case 'weekly':
      selectWeekly(data, command.id, command.firstDay, command.lastDay)
      break
    case 'update':
    case 'archive': {
      const kind = kinds.find(kind => data[kind].some(row => row.id === command.id))
      if (!kind) throw new Error('This item is no longer available. Reload to refresh the view.')
      const index = data[kind].findIndex(row => row.id === command.id)
      const record = data[kind][index]
      if (command.action === 'archive') {
        data.archive.unshift({ kind, record, archivedAt })
        data[kind].splice(index, 1)
      } else {
        const updated = { ...record, fields: { ...record.fields, ...command.fields } }
        validate(data, kind, updated, record.fields)
        data[kind][index] = updated
        if (kind === 'milestones' && updated.fields.Weekly === checked && typeof updated.fields[due] === 'string' && updated.fields[due] !== record.fields[due]) {
          selectWeekly(data, updated.id, ...weekRange(updated.fields[due]))
        }
      }
      break
    }
    case 'restore': {
      const index = data.archive.findIndex(item => item.record.id === command.id)
      if (index < 0) throw new Error('This item is no longer in Trash.')
      const [{ kind, record }] = data.archive.splice(index, 1)
      if (kind === 'tasks') {
        // Restoring a past task preserves its original plan.
        validate(data, kind, record, record.fields)
        const day = record.fields[plannedFor]
        const owners = readIds(record.fields.Owner)
        if (typeof day === 'string' && day >= dateKey(new Date()) && owners.some(id => data.tasks.filter(task => task.fields[plannedFor] === day && readIds(task.fields.Owner).includes(id)).length >= 3)) {
          record.fields[plannedFor] = null
        }
      } else validate(data, kind, record)
      if (kind === 'milestones' && record.fields.Weekly === checked) {
        const day = record.fields[due]
        if (typeof day === 'string') {
          const [first, last] = weekRange(day)
          const hasWeekly = data.milestones.some(row => {
            const date = row.fields[due]
            return row.fields.Weekly === checked && typeof date === 'string' && date >= first && date <= last
          })
          if (hasWeekly) record.fields.Weekly = unchecked
        }
      }
      data[kind].push(record)
      break
    }
  }
  return { ...data, revision: source.revision + 1 }
}

let queue: Promise<unknown> = Promise.resolve()

export function changePlanning(command: Command, teamMode: boolean): Promise<Snapshot> {
  async function save(): Promise<Snapshot> {
    const newId = crypto.randomUUID().replaceAll('-', '')
    const archivedAt = new Date().toISOString()
    if (demo) {
      const saveDemo = async () => {
        const next = apply(await readPlanning(), command, newId, archivedAt)
        localStorage.setItem(storageKey, JSON.stringify(next))
        return next
      }
      return navigator.locks ? navigator.locks.request(storageKey, saveDemo) : saveDemo()
    }

    if (!supabase) throw new Error('Workspace setup is required.')
    for (let attempt = 0; attempt < 5; attempt++) {
      const current = await readPlanning(teamMode)
      if (!teamMode && !current.editable) throw new Error('This board is read-only.')
      const next = apply(current, command, newId, archivedAt)

      if (!teamMode) {
        const fields = 'fields' in command
          ? Object.fromEntries(Object.entries(command.fields).filter(([key]) => !key.endsWith(':is_datetime')))
          : undefined
        const { data, error } = await supabase.rpc('save_public_planning_change', {
          p_revision: current.revision,
          p_command: { ...command, fields },
        })
        if (error) {
          throw new Error(error.code === '22023' ? error.message : 'Could not confirm the save. Refresh and try again.')
        }
        if (data) return data as Snapshot
        continue
      }

      if (!planningEditor) throw new Error('Workspace setup is required.')
      const { revision, ...data } = next
      const { data: updated, error } = await planningEditor.from('planning_workspace')
        .update({ data, revision }).eq('id', 1).eq('revision', current.revision)
        .select('revision').maybeSingle()
      if (error) throw new Error('The workspace could not confirm the save. Refresh before trying again.')
      if (updated) return next
    }
    throw new Error('Someone else updated the workspace. Refresh and try again.')
  }
  const pending = queue.then(save)
  queue = pending.catch(() => {})
  return pending
}

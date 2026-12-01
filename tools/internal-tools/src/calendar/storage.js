import { demo, supabase } from '../workspace'

const table = 'calendar_documents'
const bucket = 'calendar-screenshots'
const demoKey = 'muzmesh-calendar-demo-v1'
const dateKey = (date) => new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10)

function demoRows() {
  const saved = localStorage.getItem(demoKey)
  if (saved) return JSON.parse(saved)

  const timestamp = new Date().toISOString()
  const upcoming = new Date()
  upcoming.setDate(upcoming.getDate() + 2)
  return [
    { collection: 'posts', id: 'sample-statement', updated_at: timestamp, data: {
      title: 'A clearer studio homepage', date: dateKey(upcoming), time: '08:00', channel: 'linkedin-company',
      goal: 'reach', status: 'drafting', pillar: 'generated', template: 'statement',
      fields: { label: 'Design', setup: 'A page can say everything.', payoff: 'A good one makes one point.' },
      caption: 'A fictional studio talks through a simpler homepage.', alt: 'A two-tone statement about homepage design.',
      assets: {}, createdAt: timestamp, updatedAt: timestamp,
    } },
    { collection: 'posts', id: 'sample-idea', updated_at: timestamp, data: {
      title: 'Three questions for a first design review', date: '', time: '09:00', channel: 'linkedin-company',
      goal: 'reach', status: 'idea', pillar: '', template: 'text', fields: {}, assets: {}, createdAt: timestamp, updatedAt: timestamp,
    } },
  ]
}

function demoAssetStore() {
  const database = new Promise((resolve, reject) => {
    const request = indexedDB.open('muzmesh-calendar-demo-assets', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('screenshots')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })

  return async (mode, action) => {
    const db = await database
    return new Promise((resolve, reject) => {
      const transaction = db.transaction('screenshots', mode)
      const request = action(transaction.objectStore('screenshots'))
      transaction.oncomplete = () => resolve(request.result)
      transaction.onabort = () => reject(transaction.error)
    })
  }
}

function assetStorage() {
  const cached = new Map()
  let local
  return {
    async url(id) {
      if (cached.get(id)?.expires > Date.now()) return cached.get(id).url
      let url
      if (demo) {
        local ??= demoAssetStore()
        const blob = await local('readonly', (store) => store.get(id))
        if (!blob) return undefined
        url = URL.createObjectURL(blob)
      } else {
        const { data, error } = await supabase.storage.from(bucket).createSignedUrl(id, 3600)
        if (error) return undefined
        url = data.signedUrl
      }
      cached.set(id, { url, expires: demo ? Infinity : Date.now() + 45 * 60 * 1000 })
      return url
    },
    async upload(file) {
      const id = crypto.randomUUID()
      if (demo) {
        local ??= demoAssetStore()
        await local('readwrite', (store) => store.add(file, id))
      } else {
        const { error } = await supabase.storage.from(bucket).upload(id, file)
        if (error) throw error
      }
      const url = await this.url(id)
      if (!url) throw new Error('The screenshot could not be opened.')
      return { id, url }
    },
  }
}

async function withAssetUrls(rows, assets) {
  return Promise.all(rows.map(async (row) => {
    const screenshots = Object.entries(row.data.assets ?? {})
    if (!screenshots.length) return row
    const values = await Promise.all(screenshots.map(async ([field, asset]) => {
      const id = asset?.id
      return [field, typeof id === 'string' ? { id, url: await assets.url(id) } : {}]
    }))
    return { ...row, data: { ...row.data, assets: Object.fromEntries(values) } }
  }))
}

async function readRows() {
  if (demo) return demoRows()
  const rows = []
  const pageSize = 250
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase.from(table).select('collection,id,data,updated_at')
      .order('collection').order('id').range(offset, offset + pageSize - 1)
    if (error) throw error
    rows.push(...data)
    if (data.length < pageSize) return rows
  }
}

function rowSnapshot(row) {
  return { id: row?.id, exists: Boolean(row), data: () => structuredClone(row?.data) }
}

function calendarStorage() {
  const assets = assetStorage()
  const subscribers = new Set()
  let rows = []
  let refreshVersion = 0

  async function refresh() {
    const version = ++refreshVersion
    try {
      const next = await withAssetUrls(await readRows(), assets)
      if (version !== refreshVersion) return
      rows = next
      for (const sub of subscribers) {
        const selected = rows.filter((row) => row.collection === sub.collection && (!sub.id || row.id === sub.id))
        const signature = JSON.stringify(selected)
        if (sub.signature === signature) continue
        sub.signature = signature
        sub.read(sub.id ? rowSnapshot(selected[0]) : { docs: selected.map(rowSnapshot), metadata: { fromCache: false } })
      }
    } catch (error) {
      if (version !== refreshVersion) return
      for (const sub of subscribers) {
        sub.signature = undefined
        sub.error?.(error)
      }
    }
  }

  function subscribe(collection, id, read, error) {
    subscribers.add({ collection, id, read, error })
    // The original calendar registers all subscriptions in the same turn.
    if (subscribers.size === 1) queueMicrotask(refresh)
  }

  async function mutate(collection, id, action, value = {}, expectedUpdatedAt) {
    const currentRows = demo ? demoRows() : rows
    const current = currentRows.find((row) => row.collection === collection && row.id === id)
    if ((expectedUpdatedAt !== undefined && current?.data.updatedAt !== expectedUpdatedAt)
      || (!current && (action === 'update' || action === 'delete'))) {
      throw { code: 'conflict' }
    }
    const data = action === 'update' ? { ...current.data, ...value } : structuredClone(value)
    if (data.assets) {
      data.assets = Object.fromEntries(Object.entries(data.assets)
        .filter(([, asset]) => typeof asset?.id === 'string')
        .map(([key, asset]) => [key, { id: asset.id }]))
    }
    if (demo) {
      const other = currentRows.filter((row) => row !== current)
      if (action !== 'delete') other.push({ collection, id, data, updated_at: new Date().toISOString() })
      localStorage.setItem(demoKey, JSON.stringify(other))
    } else {
      const docs = supabase.from(table)
      const query = current
        ? (action === 'delete' ? docs.delete() : docs.update({ data }))
          .eq('collection', collection).eq('id', id).eq('updated_at', current.updated_at)
        : docs.insert({ collection, id, data })
      const { data: result, error } = await query.select('id').maybeSingle()
      if (error) throw error
      if (!result) throw { code: 'conflict' }
    }
    await refresh()
  }

  window.addEventListener('focus', refresh)
  if (demo) window.addEventListener('storage', (event) => { if (event.key === demoKey) refresh() })
  else window.setInterval(() => { if (!document.hidden) refresh() }, 30000)

  return {
    assets,
    collection(collection) {
      return {
        onSnapshot: (read, error) => subscribe(collection, null, read, error),
        async add(data) {
          const id = crypto.randomUUID()
          await mutate(collection, id, 'set', data)
          return { id }
        },
      }
    },
    doc(path) {
      const [collection, id] = path.split('/')
      return {
        onSnapshot: (read, error) => subscribe(collection, id, read, error),
        set: (data, expected) => mutate(collection, id, 'set', data, expected),
        update: (data) => mutate(collection, id, 'update', data),
        delete: (expected) => mutate(collection, id, 'delete', {}, expected),
      }
    },
  }
}

export async function openCalendarStorage() {
  if (demo) return calendarStorage()
  if (!supabase) throw new Error('The calendar connection needs to be configured.')
  const { data: { session }, error: sessionError } = await supabase.auth.getSession()
  if (sessionError && sessionError.name !== 'AuthSessionMissingError') throw sessionError
  if (!session) {
    location.replace('/?next=calendar')
    return null
  }
  const { data, error } = await supabase.from('workspace_members').select('user_id')
    .eq('user_id', session.user.id).maybeSingle()
  if (error) throw new Error('Team access could not be checked. Reload to try again.')
  if (!data) throw new Error('This account has no Content Calendar access.')
  supabase.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_OUT') location.replace('/?next=calendar')
  })
  return calendarStorage()
}

export function downloadFile({ filename, data }) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(data)
  link.download = filename
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

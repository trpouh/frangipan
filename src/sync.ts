import { useSyncExternalStore } from 'react'
import type { User } from '@supabase/supabase-js'
import { supabase } from './lib/supabase'
import { hasProgress, mergeStates } from './lib/merge'
import { applyRemoteState, getState, onLocalChange, type AppState } from './store'

/*
 * Cloud sync for the learning progress.
 *
 * localStorage stays the source the UI reads from (instant, works offline). When signed in:
 *  - local edits mark the copy dirty and are pushed ~2s later (and when the tab is hidden)
 *  - on sign-in / tab focus / coming online the server copy is pulled
 *  - writes carry the last seen `version`; if another device saved in between, the server
 *    rejects the write, we merge both copies (lib/merge.ts) and retry.
 */

export type SyncStatus = 'off' | 'signed-out' | 'syncing' | 'synced' | 'offline' | 'error'

interface Meta {
  /** user the local copy belongs to (null = anonymous, never synced) */
  userId: string | null
  /** server version the local copy is based on (0 = none) */
  version: number
  /** local copy has changes not yet on the server */
  dirty: boolean
  syncedAt: string | null
}

const META_KEY = 'franigpan:sync'
const PUSH_DELAY = 2000

function loadMeta(): Meta {
  try {
    const m = JSON.parse(localStorage.getItem(META_KEY) ?? '')
    if (m && typeof m === 'object') return { userId: null, version: 0, dirty: false, syncedAt: null, ...m }
  } catch {
    /* fallthrough */
  }
  return { userId: null, version: 0, dirty: false, syncedAt: null }
}

let meta: Meta = typeof localStorage !== 'undefined' ? loadMeta() : { userId: null, version: 0, dirty: false, syncedAt: null }
function saveMeta(p: Partial<Meta>) {
  meta = { ...meta, ...p }
  try {
    localStorage.setItem(META_KEY, JSON.stringify(meta))
  } catch {
    /* ignore */
  }
}

// ---------- observable sync state for the UI ----------

export interface SyncInfo {
  /** false until the stored session has been checked – don't offer the login before that */
  ready: boolean
  status: SyncStatus
  user: User | null
  error: string | null
  syncedAt: string | null
}
let info: SyncInfo = { ready: false, status: supabase ? 'signed-out' : 'off', user: null, error: null, syncedAt: meta.syncedAt }
const listeners = new Set<() => void>()
function setInfo(p: Partial<SyncInfo>) {
  info = { ...info, ...p }
  listeners.forEach((l) => l())
}
export function useSync(): SyncInfo {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => info,
  )
}

// ---------- core ----------

let user: User | null = null
let timer: ReturnType<typeof setTimeout> | undefined
let running: Promise<void> | null = null
let again = false

const errMsg = (e: unknown) => (e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String(e.message) : String(e))

/** Run one sync at a time; if asked while running, run once more afterwards. */
function sync(): Promise<void> {
  if (!supabase || !user) return Promise.resolve()
  if (running) {
    again = true
    return running
  }
  running = (async () => {
    do {
      again = false
      await syncOnce()
    } while (again)
  })().finally(() => {
    running = null
  })
  return running
}

async function syncOnce() {
  if (!supabase || !user) return
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    setInfo({ status: 'offline' })
    return
  }
  setInfo({ status: 'syncing', error: null })
  try {
    const { data: row, error } = await supabase.from('progress').select('version, data').eq('user_id', user.id).maybeSingle()
    if (error) throw error

    if (!row) {
      await push(0)
    } else if (row.version === meta.version && !meta.dirty) {
      // already up to date
    } else if (!meta.dirty) {
      applyRemoteState(row.data as AppState)
      saveMeta({ version: row.version })
    } else if (row.version === meta.version) {
      await push(row.version)
    } else {
      applyRemoteState(mergeStates(getState(), row.data as AppState))
      saveMeta({ version: row.version, dirty: true })
      await push(row.version)
    }
    const syncedAt = new Date().toISOString()
    saveMeta({ syncedAt })
    setInfo({ status: 'synced', syncedAt })
  } catch (e) {
    console.warn('[sync]', e)
    setInfo({ status: navigator.onLine ? 'error' : 'offline', error: errMsg(e) })
  }
}

/** Save the local copy on top of `base`; on conflict merge with the server copy and retry. */
async function push(base: number) {
  if (!supabase) return
  for (let attempt = 0; attempt < 4; attempt++) {
    const snapshot = getState()
    const { data, error } = await supabase.rpc('save_progress', { p_data: snapshot, p_base_version: base })
    if (error) throw error
    const res = (Array.isArray(data) ? data[0] : data) as { version: number; data: AppState | null; conflict: boolean } | undefined

    if (!res) {
      base = 0 // row vanished on the server – recreate it
      continue
    }
    if (!res.conflict) {
      // edits made while the request was in flight stay dirty
      saveMeta({ version: res.version, dirty: getState() !== snapshot })
      if (meta.dirty) schedulePush()
      return
    }
    applyRemoteState(mergeStates(getState(), res.data as AppState))
    saveMeta({ version: res.version, dirty: true })
    base = res.version
  }
  throw new Error('Speichern fehlgeschlagen (zu viele Konflikte)')
}

function schedulePush() {
  clearTimeout(timer)
  timer = setTimeout(() => void sync(), PUSH_DELAY)
}

function flush() {
  if (meta.dirty && user) {
    clearTimeout(timer)
    void sync()
  }
}

// ---------- auth ----------

async function onUser(next: User | null) {
  const prev = user
  user = next
  setInfo({ user: next, ready: true })
  if (!next) {
    setInfo({ status: supabase ? 'signed-out' : 'off' })
    return
  }
  if (prev?.id === next.id && meta.userId === next.id) return

  if (meta.userId !== next.id) {
    if (meta.userId !== null) {
      // local copy belongs to someone else – never mix accounts
      applyRemoteState(null)
      saveMeta({ userId: next.id, version: 0, dirty: false })
    } else {
      // anonymous progress from before signing in gets merged into the account
      saveMeta({ userId: next.id, version: 0, dirty: hasProgress(getState()) })
    }
  }
  await sync()
}

/** Email + password login. There is no sign-up in the app: users are created in the Supabase dashboard. */
export async function signIn(email: string, password: string) {
  if (!supabase) throw new Error('Cloud-Sync ist nicht konfiguriert')
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw new Error(error.message === 'Invalid login credentials' ? 'E-Mail oder Passwort falsch' : error.message)
}

/** Push pending changes, sign out and clear this device's copy. */
export async function signOut() {
  if (!supabase) return
  clearTimeout(timer)
  if (meta.dirty) await sync()
  if (meta.dirty && !confirm('Einige Änderungen sind noch nicht gespeichert und gehen verloren. Trotzdem abmelden?')) return
  await supabase.auth.signOut()
  applyRemoteState(null)
  saveMeta({ userId: null, version: 0, dirty: false, syncedAt: null })
  setInfo({ syncedAt: null })
}

export const syncNow = () => sync()

// ---------- wiring ----------

let started = false
export function startSync() {
  if (!supabase || started) return
  started = true

  onLocalChange(() => {
    saveMeta({ dirty: true })
    if (user) schedulePush()
  })

  // callback must not await Supabase calls directly (auth lock) – defer
  supabase.auth.onAuthStateChange((_event, session) => {
    setTimeout(() => void onUser(session?.user ?? null), 0)
  })

  window.addEventListener('online', () => void sync())
  window.addEventListener('offline', () => setInfo({ status: 'offline' }))
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush()
    else void sync()
  })
  window.addEventListener('pagehide', flush)
}

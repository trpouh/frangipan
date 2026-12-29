import { useEffect, useState, useSyncExternalStore } from 'react'
import { newState, schedule, type Rating, type SrsState } from './lib/srs'
import { shuffle } from './lib/check'
import { setSpeech } from './lib/speech'
import { builtinCards, conjCards, itemCards, lessonCards } from './data/cards'
import { cardPrefix, course, langOfCard, langOfLesson, onLangChange, type Course } from './course'
import type { CardDef, DeckId, Item, LangId, TenseId } from './data/types'

export type CardMode = 'mix' | 'type' | 'reveal'

/**
 * Progress of all courses in one record: French ids are plain, Spanish cards start with „es:“ and Spanish
 * lessons count from 1001. Streak, days and the limit of new cards per day are shared.
 */
export interface AppState {
  v: 1
  srs: Record<string, SrsState>
  lessons: Record<number, { done: boolean; score: number }>
  custom: CardDef[]
  days: Record<string, { reviews: number; fresh: number; ex: number }>
  streak: { last: string; count: number }
  settings: {
    mode: CardMode; newPerDay: number; slowAudio: boolean; voice: string | null; voiceEs?: string | null; voiceZh?: string | null
    /** include the numbers deck in the daily review (off by default) */
    numbers?: boolean
  }
}

const KEY = 'franigpan:v1'

const initial = (): AppState => ({
  v: 1,
  srs: {},
  lessons: {},
  custom: [],
  days: {},
  streak: { last: '', count: 0 },
  settings: { mode: 'mix', newPerDay: 20, slowAudio: false, voice: null },
})

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return initial()
    return normalize(JSON.parse(raw))
  } catch {
    return initial()
  }
}

let state: AppState = typeof localStorage !== 'undefined' ? load() : initial()
const applyVoice = () => setSpeech(course().locale, voiceOf(state))
applyVoice()
onLangChange(applyVoice)
const listeners = new Set<() => void>()

const changeListeners = new Set<(s: AppState) => void>()

function commit(next: AppState) {
  state = next
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* storage full or unavailable */
  }
  listeners.forEach((l) => l())
}

/** Every user-made change goes through here (and is reported to sync). */
function set(fn: (s: AppState) => AppState) {
  commit(fn(state))
  changeListeners.forEach((l) => l(state))
}

/** Called for local edits only – not for states applied from the server. */
export function onLocalChange(l: (s: AppState) => void) {
  changeListeners.add(l)
  return () => {
    changeListeners.delete(l)
  }
}

/** Replace the whole state from the server without triggering a sync. */
export function applyRemoteState(s: Partial<AppState> | null) {
  commit(normalize(s))
  applyVoice()
}

function normalize(s: Partial<AppState> | null | undefined): AppState {
  if (!s || typeof s !== 'object') return initial()
  return { ...initial(), ...s, v: 1, settings: { ...initial().settings, ...s.settings } }
}

function subscribe(l: () => void) {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

/** Whole app state; derive values with useMemo in components. */
export function useAppState(): AppState {
  return useSyncExternalStore(subscribe, () => state)
}
export const getState = () => state

/** Current time that refreshes every 30 s and when the app comes back to the foreground, so due counts stay right. */
export function useNow() {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const tick = () => setNow(Date.now())
    const t = setInterval(tick, 30_000)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [])
  return now
}

// ---------- dates & streak ----------

export const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

function bump(s: AppState, field: 'reviews' | 'fresh' | 'ex'): AppState {
  const k = dayKey()
  const day = s.days[k] ?? { reviews: 0, fresh: 0, ex: 0 }
  const yesterday = dayKey(new Date(Date.now() - 86_400_000))
  let streak = s.streak
  if (s.streak.last !== k) streak = { last: k, count: s.streak.last === yesterday ? s.streak.count + 1 : 1 }
  return { ...s, streak, days: { ...s.days, [k]: { ...day, [field]: day[field] + 1 } } }
}

export function currentStreak(s: AppState) {
  const k = dayKey()
  const yesterday = dayKey(new Date(Date.now() - 86_400_000))
  return s.streak.last === k || s.streak.last === yesterday ? s.streak.count : 0
}

// ---------- cards ----------

export function allCards(s: AppState, co: Course = course()): Map<string, CardDef> {
  const m = new Map(builtinCards(co))
  for (const c of s.custom) if (langOfCard(c.id) === co.id) m.set(c.id, c)
  return m
}

/** cards of a course the learner has unlocked (have an SRS state) */
export function activeCards(s: AppState, co: Course = course()): CardDef[] {
  const all = allCards(s, co)
  return Object.keys(s.srs).map((id) => all.get(id)).filter((c): c is CardDef => !!c)
}

/** Without `deck`: the daily review, which leaves out numbers unless switched on in the settings. */
export function dueCards(s: AppState, deck?: DeckId, now = Date.now(), co: Course = course()): CardDef[] {
  const freshLeft = Math.max(0, s.settings.newPerDay - (s.days[dayKey()]?.fresh ?? 0))
  const due: CardDef[] = []
  const fresh: CardDef[] = []
  for (const c of activeCards(s, co)) {
    if (deck ? c.deck !== deck : c.deck === 'numbers' && !s.settings.numbers) continue
    const st = s.srs[c.id]
    if (st.due > now) continue
    if (st.reps === 0) fresh.push(c)
    else due.push(c)
  }
  due.sort((a, b) => s.srs[a.id].due - s.srs[b.id].due)
  // bury siblings: only one direction of the same word per day (like Anki) – otherwise the other
  // direction would pop up as a new card right after the session is finished
  const sib = (id: string) => id.replace(/:(df|fd)$/, '').replace(/^((?:\w+:)?n:\d+):(read|listen)$/, '$1')
  const today = dayKey(new Date(now))
  const taken = new Set(due.map((c) => sib(c.id)))
  for (const [id, st] of Object.entries(s.srs)) if (st.last && dayKey(new Date(st.last)) === today) taken.add(sib(id))
  const picked: CardDef[] = []
  for (const c of fresh) {
    if (picked.length >= freshLeft) break
    if (taken.has(sib(c.id))) continue
    taken.add(sib(c.id))
    picked.push(c)
  }
  return [...due, ...shuffle(picked)]
}

export function rateCard(id: string, r: Rating) {
  set((s) => {
    const cur = s.srs[id] ?? newState()
    const next = schedule(cur, r)
    const s2 = { ...s, srs: { ...s.srs, [id]: next } }
    return bump(s2, cur.reps === 0 ? 'fresh' : 'reviews')
  })
}

function introduce(s: AppState, cards: CardDef[]): AppState {
  const srs = { ...s.srs }
  const now = Date.now()
  for (const c of cards) if (!srs[c.id]) srs[c.id] = newState(now)
  return { ...s, srs }
}

export function completeLesson(id: number, score: number) {
  const l = course().lessons.find((x) => x.id === id)!
  set((s) => {
    const prev = s.lessons[id]
    const s2 = introduce(s, lessonCards(l))
    return { ...s2, lessons: { ...s2.lessons, [id]: { done: true, score: Math.max(score, prev?.score ?? 0) } } }
  })
}

export function logExercise() {
  set((s) => bump(s, 'ex'))
}

export function addCustom(item: Item, deck: 'vocab' | 'phrase') {
  const cards = itemCards(item, deck, undefined, `${cardPrefix(course().id)}u${Date.now().toString(36)}:`).map((c) => ({ ...c, custom: true }))
  set((s) => introduce({ ...s, custom: [...s.custom, ...cards] }, cards))
}

/** Conjugation cards for single persons (0 = je). They share their ids with the lesson cards, so nothing is asked twice. */
export function addConj(verb: string, tense: TenseId, persons: number[]) {
  const all = conjCards(verb, tense)
  set((s) => {
    const cards = persons.map((p) => all[p]).filter((c) => !s.srs[c.id]).map((c) => ({ ...c, custom: true }))
    const ids = new Set(cards.map((c) => c.id))
    return introduce({ ...s, custom: [...s.custom.filter((c) => !ids.has(c.id)), ...cards] }, cards)
  })
}

/** A mistake card from a cloze exercise: the front alone does not say what is asked. */
export const isGap = (card: Pick<CardDef, 'prompt'>) => card.prompt.includes('___')

/** Store a mistake from an exercise as a card in the "Aus Fehlern" deck. */
export function addMistake(card: Omit<CardDef, 'id' | 'deck'>) {
  // a gap sentence like „Vous ___“ only becomes unique together with what it asks for (verb, tense)
  const key = isGap(card) ? `${card.prompt} ${card.hint ?? card.note ?? ''}` : card.prompt
  const id = `${cardPrefix(course().id)}m:${card.kind}:${key.toLowerCase().replace(/\s+/g, '-').slice(0, 60)}`
  set((s) => {
    if (s.custom.some((c) => c.id === id)) {
      // already collected – just make it due again
      return { ...s, srs: { ...s.srs, [id]: { ...(s.srs[id] ?? newState()), due: Date.now() } } }
    }
    const c: CardDef = { ...card, id, deck: 'mistakes', custom: true }
    return introduce({ ...s, custom: [...s.custom, c] }, [c])
  })
  return id
}

export function deleteCustom(id: string) {
  set((s) => {
    const srs = { ...s.srs }
    delete srs[id]
    return { ...s, custom: s.custom.filter((c) => c.id !== id), srs }
  })
}

export function updateSettings(p: Partial<AppState['settings']>) {
  set((s) => ({ ...s, settings: { ...s.settings, ...p } }))
}

/** chosen voice of the active course (null = automatic) */
export function voiceOf(s: AppState) {
  return ({ fr: s.settings.voice, es: s.settings.voiceEs, zh: s.settings.voiceZh }[course().id]) ?? null
}

export function setVoice(name: string | null) {
  updateSettings({ fr: { voice: name }, es: { voiceEs: name }, zh: { voiceZh: name } }[course().id])
  applyVoice()
}

/** Which course the stored progress belongs to – for devices that never chose one. */
export function inferLang(s: AppState): LangId | null {
  const langs = new Set([...Object.keys(s.srs).map(langOfCard), ...Object.keys(s.lessons).map((id) => langOfLesson(+id))])
  return (['fr', 'es', 'zh'] as const).find((l) => langs.has(l)) ?? null
}

export function exportData() {
  return JSON.stringify(state, null, 2)
}

export function importData(json: string) {
  const s = JSON.parse(json)
  if (s?.v !== 1 || typeof s.srs !== 'object') throw new Error('Keine gültige Sicherung')
  set(() => ({ ...initial(), ...s }))
}

export function resetAll() {
  set(() => initial())
}

export function isUnlocked(s: AppState, lessonId: number) {
  const lessons = course().lessons
  const idx = lessons.findIndex((l) => l.id === lessonId)
  // a lesson stays open once done, even if new lessons get inserted before it
  return idx === 0 || !!s.lessons[lessonId]?.done || !!s.lessons[lessons[idx - 1].id]?.done
}

export function nextLesson(s: AppState, co: Course = course()) {
  return co.lessons.find((l) => !s.lessons[l.id]?.done) ?? null
}

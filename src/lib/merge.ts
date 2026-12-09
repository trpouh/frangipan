import type { AppState } from '../store'
import type { SrsState } from './srs'

/**
 * Merge two diverged copies of the progress (e.g. phone and laptop both learned offline).
 * Nothing learned is lost: per card the more-practised state wins, lessons/days take the max.
 * `local` wins for settings and ties. Deleted custom cards may come back if the other
 * copy still has them.
 */
export function mergeStates(local: AppState, remote: AppState): AppState {
  const srs: Record<string, SrsState> = { ...remote.srs }
  for (const [id, l] of Object.entries(local.srs)) {
    const r = srs[id]
    if (!r || l.reps > r.reps || (l.reps === r.reps && l.due >= r.due)) srs[id] = l
  }

  const lessons: AppState['lessons'] = { ...remote.lessons }
  for (const [id, l] of Object.entries(local.lessons)) {
    const r = lessons[+id]
    lessons[+id] = r ? { done: l.done || r.done, score: Math.max(l.score, r.score) } : l
  }

  const ids = new Set(local.custom.map((c) => c.id))
  const custom = [...local.custom, ...remote.custom.filter((c) => !ids.has(c.id))]

  const days: AppState['days'] = { ...remote.days }
  for (const [k, l] of Object.entries(local.days)) {
    const r = days[k]
    days[k] = r
      ? { reviews: Math.max(l.reviews, r.reviews), fresh: Math.max(l.fresh, r.fresh), ex: Math.max(l.ex, r.ex) }
      : l
  }

  const streak =
    local.streak.last > remote.streak.last ? local.streak
    : remote.streak.last > local.streak.last ? remote.streak
    : { last: local.streak.last, count: Math.max(local.streak.count, remote.streak.count) }

  return { ...remote, ...local, v: 1, srs, lessons, custom, days, streak, settings: { ...remote.settings, ...local.settings } }
}

/** true when the state holds any learning progress worth keeping */
export function hasProgress(s: AppState) {
  return Object.keys(s.srs).length > 0 || Object.keys(s.lessons).length > 0 || s.custom.length > 0
}

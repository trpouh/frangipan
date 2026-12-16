// Simplified SM-2 scheduler (Anki-style) with learning steps.

export type Rating = 'again' | 'hard' | 'good' | 'easy'

export interface SrsState {
  /** epoch ms when the card is due */
  due: number
  /** review interval in days (0 while in learning) */
  ivl: number
  /** ease factor, e.g. 2.5 */
  ease: number
  reps: number
  lapses: number
  /** index into learning steps while learning, -1 once graduated */
  step: number
  /** epoch ms of the last rating */
  last?: number
}

const MIN = 60_000
const DAY = 86_400_000
export const LEARN_STEPS = [1 * MIN, 10 * MIN]
const GRAD_IVL = 1
const EASY_IVL = 4

export function newState(now = Date.now()): SrsState {
  return { due: now, ivl: 0, ease: 2.5, reps: 0, lapses: 0, step: 0 }
}

export function isLearning(s: SrsState) {
  return s.step >= 0
}

export function schedule(s: SrsState, r: Rating, now = Date.now()): SrsState {
  const n: SrsState = { ...s, reps: s.reps + 1, last: now }

  if (isLearning(s)) {
    if (r === 'again') {
      n.step = 0
      n.due = now + LEARN_STEPS[0]
    } else if (r === 'hard') {
      n.due = now + LEARN_STEPS[Math.min(s.step, LEARN_STEPS.length - 1)] * (s.step === 0 ? 5 : 1.5)
    } else if (r === 'good') {
      const next = s.step + 1
      if (next >= LEARN_STEPS.length) {
        n.step = -1
        n.ivl = Math.max(s.ivl, GRAD_IVL)
        n.due = now + n.ivl * DAY
      } else {
        n.step = next
        n.due = now + LEARN_STEPS[next]
      }
    } else {
      n.step = -1
      n.ivl = Math.max(s.ivl, EASY_IVL)
      n.due = now + n.ivl * DAY
    }
    return n
  }

  // review card
  if (r === 'again') {
    n.lapses = s.lapses + 1
    n.ease = Math.max(1.3, s.ease - 0.2)
    n.step = 0
    n.ivl = Math.max(1, Math.round(s.ivl * 0.5))
    n.due = now + LEARN_STEPS[0]
    return n
  }
  let ivl: number
  if (r === 'hard') {
    n.ease = Math.max(1.3, s.ease - 0.15)
    ivl = s.ivl * 1.2
  } else if (r === 'good') {
    ivl = s.ivl * s.ease
  } else {
    n.ease = s.ease + 0.15
    ivl = s.ivl * s.ease * 1.3
  }
  n.ivl = Math.max(s.ivl + 1, Math.round(ivl))
  n.due = now + n.ivl * DAY
  return n
}

/** Human-readable time until due for a given rating. */
export function previewLabel(s: SrsState, r: Rating, now = Date.now()) {
  return formatDelay(schedule(s, r, now).due - now)
}

export function formatDelay(ms: number) {
  if (ms < 60 * MIN) return `${Math.max(1, Math.round(ms / MIN))} Min.`
  if (ms < DAY) return `${Math.round(ms / (60 * MIN))} Std.`
  const d = Math.round(ms / DAY)
  if (d < 31) return d === 1 ? '1 Tag' : `${d} Tage`
  const m = Math.round(d / 30)
  return m === 1 ? '1 Monat' : `${m} Monate`
}

/** "mature" = interval of 21+ days, like Anki */
export function maturity(s: SrsState | undefined): 'new' | 'learning' | 'mature' {
  if (!s) return 'new'
  if (isLearning(s) || s.ivl < 21) return 'learning'
  return 'mature'
}

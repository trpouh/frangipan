import { describe, expect, it } from 'vitest'
import { hasProgress, mergeStates } from './merge'
import { newState } from './srs'
import type { AppState } from '../store'

const base = (): AppState => ({
  v: 1,
  srs: {},
  lessons: {},
  custom: [],
  days: {},
  streak: { last: '', count: 0 },
  settings: { mode: 'mix', newPerDay: 20, slowAudio: false, voice: null },
})

describe('mergeStates', () => {
  it('keeps the more-practised card state from either side', () => {
    const a = base(), b = base()
    a.srs.x = { ...newState(0), reps: 3 }
    b.srs.x = { ...newState(0), reps: 5 }
    b.srs.y = newState(0)
    a.srs.z = newState(0)
    const m = mergeStates(a, b)
    expect(m.srs.x.reps).toBe(5)
    expect(Object.keys(m.srs).sort()).toEqual(['x', 'y', 'z'])
  })

  it('combines lessons, days and custom cards without double counting', () => {
    const a = base(), b = base()
    a.lessons[1] = { done: true, score: 60 }
    b.lessons[1] = { done: false, score: 80 }
    b.lessons[2] = { done: true, score: 100 }
    a.days['2026-12-01'] = { reviews: 10, fresh: 2, ex: 0 }
    b.days['2026-12-01'] = { reviews: 4, fresh: 5, ex: 1 }
    a.custom = [{ id: 'c1' } as AppState['custom'][number]]
    b.custom = [{ id: 'c1' } as AppState['custom'][number], { id: 'c2' } as AppState['custom'][number]]
    const m = mergeStates(a, b)
    expect(m.lessons).toEqual({ 1: { done: true, score: 80 }, 2: { done: true, score: 100 } })
    expect(m.days['2026-12-01']).toEqual({ reviews: 10, fresh: 5, ex: 1 })
    expect(m.custom.map((c) => c.id)).toEqual(['c1', 'c2'])
  })

  it('takes the most recent streak and local settings', () => {
    const a = base(), b = base()
    a.streak = { last: '2026-12-01', count: 9 }
    b.streak = { last: '2026-12-03', count: 2 }
    a.settings.newPerDay = 40
    const m = mergeStates(a, b)
    expect(m.streak).toEqual({ last: '2026-12-03', count: 2 })
    expect(m.settings.newPerDay).toBe(40)
  })

  it('hasProgress', () => {
    expect(hasProgress(base())).toBe(false)
    const s = base()
    s.lessons[1] = { done: true, score: 1 }
    expect(hasProgress(s)).toBe(true)
  })
})

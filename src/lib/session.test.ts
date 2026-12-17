import { describe, expect, it } from 'vitest'
import { newState, schedule } from './srs'
import { comesBack, sessionProgress } from './session'

describe('review session counter', () => {
  it('moves on with every answer, also for cards that come back', () => {
    const now = Date.now()
    const srs = { a: newState(now), b: newState(now) }
    const queue: ('a' | 'b')[] = ['a', 'b']
    const labels: string[] = []
    const bar: number[] = []
    for (let pos = 0; pos < queue.length; pos++) {
      const p = sessionProgress(pos, queue.length)
      labels.push(p.label)
      bar.push(p.done / p.total)
      const id = queue[pos]
      srs[id] = schedule(srs[id], 'good', now)
      if (comesBack(srs[id], now)) queue.push(id)
    }
    expect(labels).toEqual(['1/2', '2/3', '3/4', '4/4'])
    for (let i = 1; i < bar.length; i++) expect(bar[i]).toBeGreaterThan(bar[i - 1])
  })
})

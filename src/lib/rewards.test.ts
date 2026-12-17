import { describe, expect, it } from 'vitest'
import { drawReward, REWARDS, type RewardKind } from './rewards'

describe('rewards', () => {
  it('shows every animation before one repeats, and never the same twice in a row', () => {
    let pile: RewardKind[] = []
    let last: RewardKind | undefined
    for (let round = 0; round < 200; round++) {
      const seen = new Set<RewardKind>()
      for (let i = 0; i < REWARDS.length; i++) {
        const d = drawReward(pile, last)
        expect(d.kind).not.toBe(last)
        seen.add(d.kind)
        pile = d.pile
        last = d.kind
      }
      expect(seen.size).toBe(REWARDS.length)
    }
  })
})

import { expect, it } from 'vitest'
import { comboWithCurrent, countAnswer, isMilestone, resetCombo } from './combo'

it('counts correct answers in a row', () => {
  resetCombo()
  countAnswer(true)
  countAnswer(true)
  expect(comboWithCurrent()).toBe(3)
  countAnswer(false)
  expect(comboWithCurrent()).toBe(1)
  expect([1, 2, 3, 4, 5, 6, 10, 15].filter(isMilestone)).toEqual([3, 5, 10, 15])
})

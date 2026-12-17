import { describe, expect, it } from 'vitest'
import { completeLesson, dueCards, getState, rateCard, resetAll, updateSettings } from '../store'
import { COURSES } from '../course'

const LESSONS = COURSES.fr.lessons

describe('due cards', () => {
  it('does not bring up the other direction of a word after the session is finished', () => {
    completeLesson(LESSONS[0].id, 100)
    const s = getState()
    s.settings.newPerDay = 1000
    const session = dueCards(s)
    expect(session.length).toBeGreaterThan(0)
    for (const c of session) rateCard(c.id, 'easy')
    expect(dueCards(getState())).toEqual([])
    // the buried directions come the next day
    expect(dueCards(getState(), undefined, Date.now() + 86_400_000).length).toBeGreaterThan(0)
  })

  it('leaves numbers out of the review unless they are switched on', () => {
    resetAll()
    completeLesson(LESSONS.find((l) => l.numbers)!.id, 100)
    updateSettings({ newPerDay: 1000 })
    const numbers = () => dueCards(getState()).filter((c) => c.deck === 'numbers').length
    expect(numbers()).toBe(0)
    // the deck itself can still be practised
    expect(dueCards(getState(), 'numbers').length).toBeGreaterThan(0)
    updateSettings({ numbers: true })
    expect(numbers()).toBeGreaterThan(0)
  })
})

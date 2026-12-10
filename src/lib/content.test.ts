import { describe, expect, it } from 'vitest'
import { formatNumber, frenchNumber, frenchPrice } from './numbers'
import { randomSentence, sentenceExercise, SENTENCE_VERBS } from './sentence'
import { check } from './check'
import { LESSONS, lessonNo, sentenceOptsFor } from '../data/lessons'
import { builtinCards, lessonCards } from '../data/cards'
import { formsOf, VERBS } from '../data/verbs'

describe('big numbers', () => {
  it.each([
    [1500, 'mille cinq cents'], [1995, 'mille neuf cent quatre-vingt-quinze'], [2026, 'deux mille vingt-six'],
    [200_000, 'deux cent mille'], [1_000_000, 'un million'], [2_500_000, 'deux millions cinq cent mille'],
    [80_000_000, 'quatre-vingts millions'],
  ])('%i → %s', (n, w) => expect(frenchNumber(n)).toBe(w))
  it('formats with spaces', () => expect(formatNumber(1234567)).toBe('1 234 567'))
  it('prices above 1000', () => expect(frenchPrice(120050)).toBe('mille deux cents euros cinquante'))
})

describe('verbs', () => {
  it('futur proche', () => {
    expect(formsOf('partir', 'futur')[3]).toBe('allons partir')
    expect(formsOf('se_lever', 'futur')[0]).toBe('vais me lever')
  })
  it('every lesson verb has its tense', () => {
    for (const l of LESSONS) for (const [v, t] of l.verbs ?? []) expect(() => formsOf(v, t), `${v} ${t}`).not.toThrow()
  })
  it('sentence verbs exist', () => SENTENCE_VERBS.forEach((v) => expect(VERBS[v], v).toBeTruthy()))
})

describe('random sentences', () => {
  it('produces well-formed sentences in all tenses', () => {
    for (let i = 0; i < 500; i++) {
      const s = randomSentence({ tenses: ['present', 'passe', 'futur'], negation: true })
      expect(s.fr).toMatch(/^[A-ZÀ-Ü].*\.$/)
      expect(s.fr).not.toMatch(/\b(je|ne|de) [aeéiou]/i)
      expect(s.fr).not.toMatch(/\(|undefined/)
      expect(s.de).not.toMatch(/undefined/)
      expect(check(s.fr, [s.fr, ...s.alt]).verdict).toBe('correct')
      if (s.neg) expect(s.fr).toMatch(/\bn(e |')/)
    }
  })
  it('cloze gaps rebuild the sentence', () => {
    for (let i = 0; i < 200; i++) {
      const ex = sentenceExercise({ tenses: ['present', 'passe', 'futur'], negation: true }, 'cloze')
      if (ex.type !== 'cloze') throw new Error()
      expect(ex.text.split('___').length - 1).toBe(ex.answers.length)
    }
  })
  it('known examples', () => {
    const opts = sentenceOptsFor(LESSONS)
    expect(opts.negation).toBe(true)
    expect(opts.tenses).toContain('futur')
  })
})

describe('lessons', () => {
  it('has unit 4 and unique ids', () => {
    expect(new Set(LESSONS.map((l) => l.id)).size).toBe(LESSONS.length)
    expect(new Set(LESSONS.map((l) => l.unit)).size).toBe(4)
    expect(lessonNo(LESSONS[3])).toBe(4)
  })
  it('vocab lessons have enough words', () => {
    for (const l of LESSONS.filter((x) => x.kind === 'vocab')) expect(l.vocab.length).toBeGreaterThanOrEqual(10)
  })
  it('big-number lesson makes limited cards', () => {
    const l = LESSONS.find((x) => x.id === 15)!
    expect(lessonCards(l).filter((c) => c.deck === 'numbers').length).toBe(l.numberCards!.length * 2)
    expect(builtinCards().size).toBeGreaterThan(600)
  })
  it('choose answers are valid', () => {
    for (const l of LESSONS) for (const e of l.exercises) if (e.type === 'choose') expect(e.options[e.answer]).toBeDefined()
  })
})

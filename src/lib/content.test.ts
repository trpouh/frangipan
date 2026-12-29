import { describe, expect, it } from 'vitest'
import { formatNumber, frenchNumber, frenchPrice } from './numbers'
import { everydayExercise, randomSentence, sentenceExercise, SENTENCE_VERBS } from './sentence'
import { check } from './check'
import { COURSES } from '../course'
import { lessonNo, sentenceOptsFor } from '../data/lessons'
import { builtinCards, lessonCards } from '../data/cards'
import { formsOf } from '../data/verbs'

const { lessons: LESSONS, verbs: VERBS, everyday: EVERYDAY } = COURSES.fr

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

describe('everyday words', () => {
  const opts = { tenses: ['present', 'passe', 'futur'] as const, negation: true, fillers: true }
  const gen = () => randomSentence({ ...opts, tenses: [...opts.tenses] })
  it('generated sentences stay well-formed', () => {
    for (let i = 0; i < 5000; i++) {
      const s = gen()
      expect(s.fr).toMatch(/^[A-ZÀ-Ü].*(\.|, non \?)$/)
      for (const fr of [s.fr, ...s.alt]) {
        expect(fr).not.toMatch(/\b(je|ne|de|que) [aeéiou]/i)
        expect(fr).not.toMatch(/\(|undefined| {2}/)
      }
      expect(s.de).not.toMatch(/undefined| {2}/)
      if (s.filler) {
        // the small word must show up in the German sentence too (« plus » = nicht … mehr / kein … mehr)
        expect(s.de.toLowerCase(), s.fr).toContain(s.filler.fr === 'plus' ? 'mehr' : s.filler.de.toLowerCase())
        const filled = s.filler.cloze.replace('___', s.filler.answers[0])
        expect(filled.toLowerCase()).toBe(s.fr.toLowerCase())
      }
    }
  })
  it('uses many different small words, and no « jamais / plus » before negation is taught', () => {
    const seen = new Set<string>()
    for (let i = 0; i < 5000; i++) seen.add(gen().filler?.fr ?? '')
    for (const w of ['très', 'trop', 'aussi', 'souvent', 'déjà', 'jamais', 'plus', 'En fait', 'qui', 'que', 'non']) expect(seen).toContain(w)
    for (let i = 0; i < 1000; i++) expect(randomSentence({ fillers: true }).fr).not.toMatch(/\b(jamais|plus)\b/)
  })
  it('every conversation sentence works as gap and as tiles', () => {
    for (const e of EVERYDAY) {
      const gap = everydayExercise(e, 'cloze'), build = everydayExercise(e, 'build')
      if (gap.type !== 'cloze' || build.type !== 'build') throw new Error()
      expect(gap.text.split('___').length, e.fr).toBe(2)
      expect(build.fr).toBe(gap.text.replace('___', gap.answers[0][0]))
      expect(build.fr).not.toMatch(/[[\]]/)
    }
    expect(new Set(EVERYDAY.map((e) => e.fr)).size).toBe(EVERYDAY.length)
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
  it('every grammar rule comes with trivia', () => {
    for (const l of LESSONS) for (const g of l.grammar ?? []) expect(g.trivia, `${l.id} ${g.title}`).toBeTruthy()
  })
  it('repeating the correct sentence is not accepted as everyday language', () => {
    const casual = LESSONS.flatMap((l) => l.exercises).flatMap((e) => (e.type === 'translate' && e.dir === 'fr-fr' ? [e] : []))
    expect(casual.length).toBeGreaterThan(5)
    for (const e of casual) expect(check(e.src, e.answers).verdict, e.src).toBe('wrong')
  })
  it('no word or phrase is taught twice', () => {
    const l = LESSONS.find((x) => x.id === 21)!
    const before = new Set(LESSONS.filter((x) => x !== l).flatMap((x) => lessonCards(x)).map((c) => c.id))
    const ids = lessonCards(l).map((c) => c.id)
    expect(ids.filter((id) => before.has(id))).toEqual([])
    expect(new Set(ids).size).toBe(ids.length)
  })
  it('choose answers are valid', () => {
    for (const l of LESSONS) for (const e of l.exercises) if (e.type === 'choose') expect(e.options[e.answer]).toBeDefined()
  })
})

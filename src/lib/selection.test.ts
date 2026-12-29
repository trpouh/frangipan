import { afterEach, describe, expect, it } from 'vitest'
import { COURSES, setLang } from '../course'
import { conjCards } from '../data/cards'
import type { LangId } from '../data/types'
import { expandForm, formsOf } from '../data/verbs'
import { activeCards, addConj, completeLesson, deleteCustom, getState, resetAll } from '../store'
import { readingOf } from './reading'
import { personInText, picked, shortMeaning, tapWord, type Selection } from './selection'

afterEach(() => {
  resetAll()
  setLang('fr')
})
const story = (title: string, lang: LangId = 'fr') => COURSES[lang].texts.find((t) => t.title === title)!.parts
const at = (parts: { t: string }[], word: string) => {
  const i = parts.findIndex((p) => p.t === word)
  expect(i, word).toBeGreaterThanOrEqual(0)
  return i
}

describe('selecting words', () => {
  const parts = story('Au marché')
  const tap = (...words: string[]) => words.reduce<Selection | null>((sel, w) => tapWord(parts, sel, 0, at(parts, w)), null)
  const text = (sel: Selection | null) => sel && picked(parts, sel).text
  it('extends to both sides, shortens at the ends and starts again elsewhere', () => {
    expect(text(tap('va', 'au', 'marché'))).toBe('va au marché')
    expect(text(tap('marché', 'au', 'va'))).toBe('va au marché')
    expect(text(tap('va', 'au', 'marché', 'marché'))).toBe('va au')
    expect(text(tap('va', 'au', 'marché', 'va'))).toBe('au marché')
    expect(text(tap('va', 'au', 'marché', 'au'))).toBe('au')
    expect(text(tap('va', 'fleurs'))).toBe('fleurs')
    expect(tap('va', 'va')).toBe(null)
  })
  it('never extends into another text', () => {
    expect(tapWord(parts, { story: 1, from: 0, to: 0 }, 0, 2)).toEqual({ story: 0, from: 2, to: 2 })
  })
  it('stays inside the text at its first and last word', () => {
    const last = parts.map((p) => !!p.de).lastIndexOf(true)
    expect(tapWord(parts, { story: 0, from: 0, to: 0 }, 0, last)).toEqual({ story: 0, from: last, to: last })
    expect(tapWord(parts, { story: 0, from: last, to: last }, 0, last)).toBe(null)
  })
  it('suggests a card without remarks and without the capital of a sentence start', () => {
    expect(shortMeaning("er; hier: es (l'argent ist maskulin)")).toBe('es')
    expect(shortMeaning('(leitet eine Frage ein)')).toBe('')
    expect(shortMeaning('ist; hier (mit on): sind')).toBe('sind')
    expect(picked(parts, tap('Le samedi')!)).toMatchObject({ text: 'le samedi', de: 'samstags', phrase: false })
    expect(picked(parts, tap('Marie')!).text).toBe('Marie')
    expect(picked(parts, tap('va', 'au')!)).toMatchObject({ meaning: 'geht · zum / auf den', phrase: true, verbs: [{ key: 'aller', tense: 'present' }] })
  })
  it('leaves quotes and chat dashes out of a phrase', () => {
    const chat = story("T'es où ?")
    const to = at(chat, 'arrive')
    expect(picked(chat, { story: 0, from: at(chat, 'place'), to }).text).toBe("place ! J'arrive")
  })
})

describe('verbs in texts', () => {
  it('finds the person of the form, by its pronoun if there is one', () => {
    const forms = formsOf('acheter', 'present').map(expandForm)
    const parts = story('Au marché')
    expect(personInText(parts, at(parts, 'achète'), forms)).toBe(2)
    expect(personInText([{ t: "J'", de: 'ich' }, { t: 'achète', de: 'kaufe' }], 1, forms)).toBe(0)
    expect(personInText([{ t: 'mangé', de: 'gegessen' }], 0, forms)).toBe(-1)
  })
  it('every verb form belongs to a tense the course has', () => {
    for (const lang of ['fr', 'es', 'zh'] as const) {
      const c = COURSES[lang]
      for (const t of c.texts) for (const p of t.parts) if (p.verb) expect(() => formsOf(p.verb!.key, p.verb!.tense, c), `${t.title}: ${p.t}`).not.toThrow()
    }
  })
  it('adds single persons once, also when the lesson comes later', () => {
    addConj('être', 'present', [0, 2])
    addConj('être', 'present', [0, 1])
    const ids = conjCards('être', 'present').map((c) => c.id)
    expect(getState().custom.map((c) => c.id).sort()).toEqual([ids[0], ids[1], ids[2]].sort())
    completeLesson(3, 80)
    const all = activeCards(getState()).map((c) => c.id)
    expect(new Set(all).size).toBe(all.length)
    for (const id of ids) expect(all).toContain(id)
  })
  it('works for verbs that no lesson teaches and can be deleted', () => {
    setLang('es')
    addConj('vender', 'present', [5])
    const [c] = activeCards(getState())
    expect(c).toMatchObject({ id: 'es:c:vender:present:5', deck: 'conj', custom: true })
    expect(c.answers).toContain('ellos venden')
    deleteCustom(c.id)
    expect(activeCards(getState())).toEqual([])
  })
})

describe('texts of all courses', () => {
  it('are ordered by level and have different titles', () => {
    for (const { texts } of Object.values(COURSES)) {
      expect(texts.length).toBeGreaterThan(4)
      const levels = texts.map((t) => t.level)
      expect(levels).toEqual([...levels].sort())
      expect(new Set(texts.map((t) => t.title)).size).toBe(texts.length)
    }
  })
  it('Chinese words and titles have pinyin, and it goes onto the card', () => {
    for (const t of COURSES.zh.texts) {
      expect(readingOf(t.title, COURSES.zh), t.title).toBeTruthy()
      for (const p of t.parts) if (p.de) expect(p.py, p.t).toBeTruthy()
    }
    const parts = story('在咖啡馆', 'zh')
    expect(picked(parts, { story: 0, from: at(parts, '一杯'), to: at(parts, '咖啡') })).toMatchObject({ text: '一杯咖啡', py: 'yī bēi kāfēi', de: 'eine Tasse Kaffee', verbs: [] })
  })
})

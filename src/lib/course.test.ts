import { afterEach, describe, expect, it } from 'vitest'
import { COURSES, langOfCard, setLang } from '../course'
import { builtinCards } from '../data/cards'
import { check } from './check'
import { mergeStates } from './merge'
import { spanishNumber, spanishPrice } from './numbers.es'
import { activeCards, addCustom, addMistake, completeLesson, currentStreak, dueCards, getState, inferLang, isUnlocked, logExercise, nextLesson, resetAll } from '../store'
import ids from './fixtures/fr-card-ids.json'

const { fr, es } = COURSES
afterEach(() => {
  resetAll()
  setLang('fr')
})

describe('stored progress', () => {
  // Learners' progress hangs on these ids. Adding is fine; a missing one means lost progress.
  it('every French card and lesson id still exists', () => {
    const cards = builtinCards(fr)
    expect(ids.cards.filter((id) => !cards.has(id))).toEqual([])
    const lessons = new Set(fr.lessons.map((l) => l.id))
    expect(ids.lessons.filter((id) => !lessons.has(id))).toEqual([])
  })
  it('Spanish ids never collide with French ones', () => {
    for (const id of builtinCards(es).keys()) expect(langOfCard(id)).toBe('es')
    for (const id of builtinCards(fr).keys()) expect(langOfCard(id)).toBe('fr')
    expect(es.lessons.every((l) => l.id > 1000)).toBe(true)
  })
})

describe('two courses side by side', () => {
  it('keeps cards and lessons apart and shares the streak', () => {
    completeLesson(fr.lessons[0].id, 90)
    const french = activeCards(getState()).length
    expect(inferLang(getState())).toBe('fr')
    setLang('es')
    expect(activeCards(getState())).toEqual([])
    expect(nextLesson(getState())).toBe(es.lessons[0])
    expect(isUnlocked(getState(), es.lessons[1].id)).toBe(false)
    completeLesson(es.lessons[0].id, 80)
    logExercise()
    addCustom({ fr: 'la playa', de: 'der Strand' }, 'vocab')
    addMistake({ kind: 'de-fr', prompt: 'Hallo', answers: ['hola'] })
    expect(isUnlocked(getState(), es.lessons[1].id)).toBe(true)
    expect(activeCards(getState()).every((c) => langOfCard(c.id) === 'es')).toBe(true)
    expect(dueCards(getState()).length).toBeGreaterThan(0)
    setLang('fr')
    expect(activeCards(getState()).length).toBe(french)
    expect(dueCards(getState()).every((c) => langOfCard(c.id) === 'fr')).toBe(true)
    expect(currentStreak(getState())).toBe(1)
  })
  it('infers Spanish only when there is nothing French', () => {
    expect(inferLang(getState())).toBe(null)
    setLang('es')
    completeLesson(es.lessons[0].id, 80)
    expect(inferLang(getState())).toBe('es')
  })
  it('merging devices keeps both courses', () => {
    completeLesson(fr.lessons[0].id, 90)
    const a = getState()
    resetAll()
    setLang('es')
    completeLesson(es.lessons[0].id, 80)
    const m = mergeStates(a, getState())
    expect(Object.keys(m.lessons)).toEqual(['1', '1001'])
    expect(activeCards(m, fr).length).toBe(activeCards(a, fr).length)
  })
})

describe('Spanish course', () => {
  it.each([[0, 'cero'], [16, 'dieciséis'], [21, 'veintiuno'], [42, 'cuarenta y dos'], [100, 'cien'], [101, 'ciento uno'], [555, 'quinientos cincuenta y cinco'],
    [1000, 'mil'], [21_000, 'veintiún mil'], [2026, 'dos mil veintiséis']])('%i → %s', (n, w) => expect(spanishNumber(n)).toBe(w))
  it('prices', () => {
    expect(spanishPrice(100)).toBe('un euro')
    expect(spanishPrice(750)).toBe('siete euros con cincuenta')
    expect(es.priceSentence(2100)).toBe('Son veintiún euros.')
  })
  it('no two different words share a card id', () => {
    const words = es.lessons.flatMap((l) => [...l.vocab, ...l.phrases])
    expect(builtinCards(es).size).toBeGreaterThan(100)
    expect(new Set(words.map((w) => w.fr)).size).toBe(words.length)
    expect([...builtinCards(es).keys()].filter((id) => /^es:[vp]:/.test(id)).length).toBe(words.length * 2)
  })
  it('accepts answers without ¿ ¡ and the conjugation with or without pronoun', () => {
    expect(check('como te llamas', ['¿Cómo te llamas?']).verdict).toBe('accent')
    expect(check('¡hola', ['hola']).verdict).toBe('correct')
    const c = builtinCards(es).get('es:c:estar:present:0')!
    for (const a of ['estoy', 'yo estoy']) expect(check(a, c.answers).verdict).toBe('correct')
  })
  it('the first lesson has material for every practice kind', () => {
    const types = es.lessons[0].exercises.map((e) => e.type)
    for (const t of ['listen', 'cloze', 'translate']) expect(types).toContain(t)
  })
})

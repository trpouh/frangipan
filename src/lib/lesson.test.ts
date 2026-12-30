import { afterEach, describe, expect, it } from 'vitest'
import { COURSES, setLang } from '../course'
import type { LangId } from '../data/types'
import { afterAnswer, buildLesson, drawValue, firstLetters, formParts, practises, type Step } from './lesson'

afterEach(() => setLang('fr'))
const heure = COURSES.fr.lessons.find((l) => l.id === 7)!

describe('building a lesson', () => {
  it.each(['fr', 'es', 'zh'] as LangId[])('%s: asks for every word, phrase and verb that becomes a card', (lang) => {
    setLang(lang)
    for (const l of COURSES[lang].lessons) {
      const exs = buildLesson(l).map((s) => s.ex)
      for (const it of [...l.vocab, ...l.phrases]) {
        const asked = exs.some((ex) => practises(ex, it) || (ex.type === 'choose' && ex.prompt.includes(`«\u00a0${it.fr}\u00a0»`)))
        expect(asked, `${lang} ${l.title}: ${it.fr}`).toBe(true)
      }
      for (const [verb, tense] of l.verbs ?? []) expect(exs).toContainEqual({ type: 'conj', verb, tense })
      for (const ex of l.exercises) if (!('value' in ex) && !['number', 'price', 'time'].includes(ex.type)) expect(exs).toContain(ex)
      for (const ex of exs) if (ex.type === 'choose') expect(new Set(ex.options).size, `${l.title}: ${ex.prompt}`).toBe(ex.options.length)
    }
  })
  it('lessons without typing stay without typing', () => {
    setLang('zh')
    for (const l of COURSES.zh.lessons.filter((x) => x.tap)) {
      for (const { ex } of buildLesson(l)) expect(['choose', 'listen', 'build']).toContain(ex.type)
    }
  })
  it('knows which questions already have a card', () => {
    const steps = buildLesson(heure)
    expect(steps.find((s) => s.ex.type === 'translate' && s.ex.src === 'Wie spät ist es?')?.own).toBe(true)
    expect(steps.find((s) => s.ex.type === 'cloze' && s.ex.text.includes('midi'))?.own).toBe(false)
  })
  it('L\'heure reminds of its verbs without making cards of them', () => {
    expect(heure.recap).toEqual([['être', 'present'], ['prendre', 'present']])
    expect(buildLesson(heure).some((s) => s.ex.type === 'conj')).toBe(false)
  })
})

describe('repeating mistakes', () => {
  const step = (): Step => ({ ex: { type: 'time' }, round: 0 })
  it('puts a wrong answer at the end, at most twice', () => {
    let q = [step(), step()]
    q = afterAnswer(q, 0, false)
    expect(q.map((s) => s.round)).toEqual([0, 0, 1])
    q = afterAnswer(q, 1, true)
    expect(q).toHaveLength(3)
    q = afterAnswer(q, 2, false)
    q = afterAnswer(q, 3, false)
    expect(q.map((s) => s.round)).toEqual([0, 0, 1, 2])
  })
  it('asks for the same time again', () => {
    for (const { ex } of buildLesson(heure)) if (ex.type === 'time') expect(drawValue(ex)).toBe(drawValue(ex))
    const times = buildLesson(heure).filter((s) => s.ex.type === 'time')
    expect(times.length).toBeGreaterThan(0)
    for (const { ex } of times) expect(ex).toHaveProperty('value')
  })
})

describe('hints and overview', () => {
  it('shows first letters only', () => {
    expect(firstLetters('Quelle heure est-il ?')).toBe('Q_____ h____ e__-__ ?')
    expect(firstLetters("aujourd'hui")).toBe("a______'___")
  })
  it('marks what changes with the person', () => {
    const hot = (f: string[], t: 'present' | 'passe') => formParts(f, t).map((p) => p.filter((x) => x.hot).map((x) => x.t).join(''))
    expect(hot(['parle', 'parles', 'parle', 'parlons', 'parlez', 'parlent'], 'present')).toEqual(['e', 'es', 'e', 'ons', 'ez', 'ent'])
    expect(hot(['suis', 'es', 'est', 'sommes', 'êtes', 'sont'], 'present').join('')).toBe('')
    expect(hot(['ai mangé', 'as mangé'], 'passe')).toEqual(['ai', 'as'])
    for (const f of [['parle', 'parles'], ['me lève', 'nous levons']]) expect(formParts(f, 'present').map((p) => p.map((x) => x.t).join(''))).toEqual(f)
  })
})

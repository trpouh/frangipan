import { describe, expect, it } from 'vitest'
import { check, diff, markTyped, normalize } from './check'
import { frenchNumber, frenchPrice, numberSolutions } from './numbers'
import { newState, schedule } from './srs'
import { expandForm } from '../data/verbs'
import { builtinCards, conjCards } from '../data/cards'

describe('numbers', () => {
  it.each([
    [0, 'zéro'], [17, 'dix-sept'], [21, 'vingt et un'], [71, 'soixante et onze'], [77, 'soixante-dix-sept'],
    [80, 'quatre-vingts'], [81, 'quatre-vingt-un'], [91, 'quatre-vingt-onze'], [100, 'cent'],
    [200, 'deux cents'], [201, 'deux cent un'], [1000, 'mille'], [80000, 'quatre-vingt mille'],
  ])('%i → %s', (n, w) => expect(frenchNumber(n)).toBe(w))
  it('accepts hyphenated spelling', () => expect(numberSolutions(21)).toContain('vingt-et-un'))
  it('prices', () => expect(frenchPrice(750)).toBe('sept euros cinquante'))
})

describe('check', () => {
  it('ignores case, punctuation and apostrophe style', () => {
    expect(check('je m’appelle paul', ["Je m'appelle Paul."]).verdict).toBe('correct')
  })
  it('flags missing accents separately', () => {
    expect(check('la soeur', ['la sœur']).verdict).toBe('accent')
    expect(check('tres bien', ['très bien']).verdict).toBe('accent')
  })
  it('tolerates one typo only for longer answers', () => {
    expect(check('l’adittion', ["l'addition"]).verdict).toBe('wrong')
    expect(check("je voudrais un cafe s'il vous plai", ["Je voudrais un café, s'il vous plaît."]).verdict).not.toBe('correct')
    expect(check('un', ['une']).verdict).toBe('wrong')
  })
  it('picks the best of several solutions', () => {
    expect(check("Tu t'appelles comment", ["Comment tu t'appelles ?", "Tu t'appelles comment ?"]).verdict).toBe('correct')
  })
  it('diffs prennons vs prenons', () => {
    const d = diff('prennons', 'prenons')
    expect(d.filter((p) => p.k === 'del').map((p) => p.t).join('')).toBe('n')
  })
  it('marks only the mistakes in the typed answer', () => {
    const bad = (a: string, b: string) => markTyped(a, b).filter((p) => p.bad).map((p) => p.t.trim())
    expect(bad('prennons', 'prenons')).toEqual(['n'])
    expect(bad('Wir nehmen den Zug um acht Stunden.', 'Wir nehmen den Zug um acht Uhr.')).toEqual(['Stunden.'])
    expect(bad('prennons', 'bonjour')).toEqual(['prennons'])
    // the typed text itself is never changed
    for (const [a, b] of [['je suis fatige', 'Je suis très fatigué.'], ['la soeur', 'le frère']]) expect(markTyped(a, b).map((p) => p.t).join('')).toBe(a)
  })
  it('normalizes guillemets', () => expect(normalize('« Ça va ? »')).toBe('ça va'))
})

describe('srs', () => {
  it('graduates after two goods and grows interval', () => {
    let s = newState(0)
    s = schedule(s, 'good', 0)
    expect(s.step).toBe(1)
    s = schedule(s, 'good', 0)
    expect(s.step).toBe(-1)
    expect(s.ivl).toBe(1)
    s = schedule(s, 'good', 0)
    expect(s.ivl).toBeGreaterThanOrEqual(2)
  })
  it('lapses on again', () => {
    let s = { ...newState(0), step: -1, ivl: 10 }
    s = schedule(s, 'again', 0)
    expect(s.lapses).toBe(1)
    expect(s.step).toBe(0)
  })
})

describe('cards', () => {
  it('expands (e)(s) forms', () => {
    expect(expandForm('êtes allé(e)(s)')).toEqual(['êtes allé', 'êtes allés', 'êtes allée', 'êtes allées'])
  })
  it('conjugation accepts pronoun forms', () => {
    const c = conjCards('avoir', 'present')[0]
    expect(c.prompt).toBe('je — ?')
    expect(check("j'ai", c.answers).verdict).toBe('correct')
    expect(check('ai', c.answers).verdict).toBe('correct')
    const il = conjCards('aller', 'passe')[2]
    expect(check('elle est allée', il.answers).verdict).toBe('correct')
  })
  it('builds unique ids', () => {
    expect(builtinCards().size).toBeGreaterThan(300)
  })
})

import { tokenize } from './check'
describe('tokenize', () => {
  it('keeps French punctuation on the word', () => {
    expect(tokenize('Bonjour, ça va ?')).toEqual(['Bonjour,', 'ça', 'va ?'])
  })
  it('check accepts joined tiles', () => {
    expect(check(tokenize('Bonjour, ça va ?').join(' '), ['Bonjour, ça va ?']).verdict).toBe('correct')
  })
})

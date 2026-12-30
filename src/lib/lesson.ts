import { course } from '../course'
import { expandForm, formsOf } from '../data/verbs'
import { sentenceOptsFor } from '../data/lessons'
import type { Exercise, Item, Lesson, TenseId } from '../data/types'
import { normalize, shuffle } from './check'
import { sentenceExercise } from './sentence'

/** One question of a lesson run. */
export interface Step {
  ex: Exercise
  /** asks for a word, phrase or verb of the lesson: it already has its cards, a mistake needs no extra one */
  own?: boolean
  /** how often it has already come back after a wrong answer (then it has a hint) */
  round: number
}

export const MAX_REPEATS = 2

/** A wrong answer comes back at the end of the lesson. */
export function afterAnswer(queue: Step[], pos: number, ok: boolean): Step[] {
  const s = queue[pos]
  return ok || s.round >= MAX_REPEATS ? queue : [...queue, { ...s, round: s.round + 1 }]
}

const same = (a: string, b: string) => normalize(a) === normalize(b)
const accepted = (it: Item) => [it.fr, ...(it.alt ?? [])]

/** Does the exercise ask for exactly this word or phrase? */
export function practises(ex: Exercise, it: Item): boolean {
  const is = (s: string) => accepted(it).some((x) => same(x, s))
  switch (ex.type) {
    case 'listen':
    case 'build': return is(ex.fr)
    case 'translate': return ex.dir === 'de-fr' ? ex.answers.some(is) : ex.dir === 'fr-de' && is(ex.src)
    case 'cloze': return is(ex.text.split('___').map((p, i) => p + (ex.answers[i]?.[0] ?? '')).join(''))
    case 'choose': return is(ex.options[ex.answer])
    default: return false
  }
}

export function vocabQuestion(l: Lesson, it: Item, i: number): Exercise {
  // never offer a second right answer
  const others = shuffle(l.vocab.filter((v) => v.fr !== it.fr && v.de !== it.de)).slice(0, 2)
  // tap-only lessons: just the two kinds with options to choose from
  switch (l.tap ? (i % 2) * 2 : i % 4) {
    case 0: {
      const options = shuffle([it.de, ...others.map((v) => v.de)])
      return { type: 'choose', prompt: `Was heißt «\u00a0${it.fr}\u00a0»\u00a0?`, options, answer: options.indexOf(it.de), speak: it.fr, explain: it.note }
    }
    case 1: return { type: 'translate', dir: 'de-fr', src: it.de, answers: [it.fr, ...(it.py ? [it.py] : []), ...(it.alt ?? [])], explain: it.note }
    case 2: {
      const options = shuffle([it.fr, ...others.map((v) => v.fr)])
      return { type: 'choose', prompt: `Wie sagt man „${it.de}“?`, options, answer: options.indexOf(it.fr), explain: it.note }
    }
    default: return { type: 'translate', dir: 'fr-de', src: it.fr, answers: [it.de, ...(it.deAlt ?? [])], explain: it.note }
  }
}

const phraseQuestion = (p: Item, i: number): Exercise =>
  i % 2 ? { type: 'listen', fr: p.fr, de: p.de, py: p.py } : { type: 'build', de: p.de, fr: p.fr, py: p.py, alt: p.alt, explain: p.note }

/** Spreads `b` evenly over `a`; both keep their order. */
function spread<T>(a: T[], b: T[]): T[] {
  const at = (list: T[], off: number) => list.map((x, i) => ({ x, k: (i + off) / list.length }))
  return [...at(a, 0), ...at(b, 0.5)].sort((x, y) => x.k - y.k).map((e) => e.x)
}

/**
 * All questions of a lesson. Every word, phrase and verb that becomes a card is asked at least once;
 * numbers are only sampled by the authored exercises (a range can have 80 of them).
 */
export function buildLesson(l: Lesson): Step[] {
  const items = [...l.vocab, ...l.phrases]
  const authored = l.exercises.map((ex): Step => ({ ex: withValue(ex), own: items.some((it) => practises(ex, it)), round: 0 }))
  if (l.kind === 'theory') return authored
  const missing = (list: Item[]) => shuffle(list.filter((it) => !l.exercises.some((ex) => practises(ex, it))))
  const own = (ex: Exercise): Step => ({ ex, own: true, round: 0 })
  const words = missing(l.vocab).map((it, i) => own(vocabQuestion(l, it, i)))
  const phrases = missing(l.phrases).map((it, i) => own(phraseQuestion(it, i)))
  const tables = (l.verbs ?? []).map(([verb, tense]) => own({ type: 'conj', verb, tense }))
  // lessons with verbs get two random sentences built from everything learned so far
  const sentences: Step[] = []
  if (l.verbs?.length && course().sentences) {
    const lessons = course().lessons
    const opts = sentenceOptsFor(lessons.slice(0, lessons.indexOf(l) + 1))
    sentences.push({ ex: sentenceExercise(opts, 'build'), round: 0 }, { ex: sentenceExercise(opts, 'cloze'), round: 0 })
  }
  // the parts come first, whole sentences after them
  return spread([...words, ...phrases], [...tables, ...authored, ...sentences])
}

const PRICE_CENTS = [0, 0, 10, 20, 25, 40, 50, 50, 60, 75, 80, 90, 95, 99]
const MINUTES = [0, 0, 5, 10, 15, 20, 25, 30, 30, 40, 45, 50]
const rnd = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1))
const oneOf = (a: number[]) => a[rnd(0, a.length - 1)]

/** What a number, price (in cents) or time (in minutes) exercise asks for. */
export function drawValue(ex: Extract<Exercise, { type: 'number' | 'price' | 'time' }>): number {
  if (ex.value !== undefined) return ex.value
  if (ex.type === 'number') return rnd(ex.min, ex.max)
  if (ex.type === 'price') return rnd(1, ex.max ?? 30) * 100 + oneOf(PRICE_CENTS)
  return rnd(1, 23) * 60 + oneOf(MINUTES)
}

/** Fixes the drawn value, so that a repeated question is the same one. */
const withValue = (ex: Exercise): Exercise =>
  ex.type === 'number' || ex.type === 'price' || ex.type === 'time' ? { ...ex, value: drawValue(ex) } : ex

/** „Quelle heure“ → „Q_____ h____“: the first letter of every word. */
export const firstLetters = (s: string) =>
  s.split(/(\s+)/).map((w) => {
    let first = true
    return w.replace(/\p{L}|\p{N}/gu, (ch) => {
      if (!first) return '_'
      first = false
      return ch
    })
  }).join('')

/** Splits a verb form into the part that stays and the part that changes with the person. */
export function formParts(forms: string[], tense: TenseId): { t: string; hot: boolean }[][] {
  if (tense !== 'present') {
    // « ai mangé », « vais partir »: only what stands before the last word is conjugated
    return forms.map((f) => {
      const cut = f.lastIndexOf(' ')
      return cut < 0 ? [{ t: f, hot: false }] : [{ t: f.slice(0, cut), hot: true }, { t: f.slice(cut), hot: false }]
    })
  }
  // reflexive verbs: « me lève » – the pronoun is not part of the stem
  const split = forms.map((f) => {
    const cut = f.lastIndexOf(' ') + 1
    return [f.slice(0, cut), f.slice(cut)]
  })
  const last = split.map((s) => s[1])
  let n = 0
  while (last.every((f) => f.length > n && f[n] === last[0][n])) n++
  // too little in common (être, aller): nothing to highlight
  if (n < 2) return forms.map((f) => [{ t: f, hot: false }])
  return split.map(([pre, f]) => [{ t: pre + f.slice(0, n), hot: false }, { t: f.slice(n), hot: true }].filter((p) => p.t))
}

/** One spelling per person for the table: « allé(e) » → « allé » */
export const tableForms = (verb: string, tense: TenseId) => formsOf(verb, tense).map((f) => expandForm(f)[0])

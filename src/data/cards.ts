import { cardPrefix, course, type Course } from '../course'
import { formsOf, pronounFor, expandForm } from './verbs'
import { formatNumber } from '../lib/numbers'
import type { CardDef, DeckId, Item, LangId, Lesson, TenseId } from './types'

// Card ids are the key of the stored progress: never change how they are built.

export const decks = (c: Course = course()): { id: DeckId; name: string; meta: string }[] => [
  { id: 'vocab' as const, name: 'Vokabeln', meta: `DE ⇄ ${c.code}` },
  { id: 'phrase' as const, name: 'Phrasen', meta: `DE ⇄ ${c.code} · Hören` },
  { id: 'conj' as const, name: 'Konjugation', meta: 'Tippen' },
  { id: 'numbers' as const, name: 'Zahlen', meta: 'Zahl ⇄ Wort · Hören' },
  { id: 'mistakes' as const, name: 'Aus Fehlern', meta: 'automatisch gesammelt' },
].filter((d) => d.id !== 'conj' || hasVerbs(c))

/** Chinese has no conjugation */
export const hasVerbs = (c: Course = course()) => Object.keys(c.verbs).length > 0

export const slug = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export function itemCards(it: Item, deck: 'vocab' | 'phrase', lesson?: number, idPrefix = ''): CardDef[] {
  // Chinese characters have no slug (and toneless pinyin would merge 买 and 卖): they are the key themselves
  const key = /[\u3400-\u9fff]/.test(it.fr) ? it.fr.replace(/[\s。，？！.,?!]/g, '') : slug(it.fr)
  const base = `${idPrefix}${deck[0]}:${key}`
  const reading = it.py ? { reading: it.py } : {}
  return [
    {
      id: `${base}:df`, deck, kind: 'de-fr', prompt: it.de,
      answers: [it.fr, ...(it.py ? [it.py] : []), ...(it.alt ?? [])], speak: it.fr, note: it.note, lesson, ...reading,
    },
    {
      id: `${base}:fd`, deck, kind: 'fr-de', prompt: it.fr,
      answers: [it.de, ...(it.deAlt ?? [])], speak: it.fr, note: it.note, lesson, ...reading,
    },
  ]
}

export function conjCards(verb: string, tense: TenseId, lesson?: number, c: Course = course()): CardDef[] {
  const v = c.verbs[verb]
  return formsOf(verb, tense, c).map((form, person) => {
    const variants = expandForm(form)
    const pron = pronounFor(person, variants[0], c)
    const pronouns = pron === "j'" ? ["j'"] : c.persons[person].split(' / ')
    const withPron = (f: string, p = pronouns[0]) => (p === "j'" ? `j'${f}` : `${p} ${f}`)
    return {
      id: `${cardPrefix(c.id)}c:${slug(verb)}:${tense}:${person}`,
      deck: 'conj' as const,
      kind: 'conj' as const,
      prompt: `${pron === "j'" ? 'je' : c.persons[person]} — ?`,
      answers: [form, ...variants.filter((x) => x !== form), ...variants.flatMap((f) => pronouns.map((p) => withPron(f, p)))],
      speak: withPron(variants[0]),
      note: v.note,
      lesson,
      conj: { verb, meaning: v.de, tense, person },
    }
  })
}

export function numberCards(n: number, lesson?: number, c: Course = course()): CardDef[] {
  const id = `${cardPrefix(c.id)}n:${n}`
  return [
    { id: `${id}:read`, deck: 'numbers', kind: 'num-read', prompt: formatNumber(n), answers: c.numberSolutions(n), speak: c.number(n), lesson, ...(c.numberReading ? { reading: c.numberReading(n) } : {}) },
    { id: `${id}:listen`, deck: 'numbers', kind: 'num-listen', prompt: '', answers: n >= 10000 ? [formatNumber(n), String(n)] : [String(n)], speak: c.number(n), lesson },
  ]
}

export function lessonCards(l: Lesson, c: Course = course()): CardDef[] {
  const prefix = cardPrefix(c.id)
  const out: CardDef[] = []
  for (const it of l.vocab) out.push(...itemCards(it, 'vocab', l.id, prefix))
  for (const it of l.phrases) out.push(...itemCards(it, 'phrase', l.id, prefix))
  for (const [verb, tense] of l.verbs ?? []) out.push(...conjCards(verb, tense, l.id, c))
  if (l.numberCards) for (const n of l.numberCards) out.push(...numberCards(n, l.id, c))
  else if (l.numbers) for (let n = l.numbers[0]; n <= l.numbers[1]; n++) out.push(...numberCards(n, l.id, c))
  return out
}

const builtin: Partial<Record<LangId, Map<string, CardDef>>> = {}
export function builtinCards(c: Course = course()): Map<string, CardDef> {
  let m = builtin[c.id]
  if (!m) {
    m = builtin[c.id] = new Map()
    for (const l of c.lessons) for (const card of lessonCards(l, c)) if (!m.has(card.id)) m.set(card.id, card)
  }
  return m
}

export const tenseLabel = (t: TenseId) => course().tenses[t]

import { LESSONS } from './lessons'
import { formsOf, pronounFor, expandForm, VERBS, TENSES, PERSONS } from './verbs'
import { formatNumber, frenchNumber, numberSolutions } from '../lib/numbers'
import type { CardDef, DeckId, Item, Lesson, TenseId } from './types'

export const DECKS: { id: DeckId; name: string; meta: string }[] = [
  { id: 'vocab', name: 'Vokabeln', meta: 'DE ⇄ FR' },
  { id: 'phrase', name: 'Phrasen', meta: 'DE ⇄ FR · Hören' },
  { id: 'conj', name: 'Konjugation', meta: 'Tippen' },
  { id: 'numbers', name: 'Zahlen', meta: 'Zahl ⇄ Wort · Hören' },
  { id: 'mistakes', name: 'Aus Fehlern', meta: 'automatisch gesammelt' },
]

export const slug = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export function itemCards(it: Item, deck: 'vocab' | 'phrase', lesson?: number, idPrefix = ''): CardDef[] {
  const base = `${idPrefix}${deck[0]}:${slug(it.fr)}`
  return [
    {
      id: `${base}:df`, deck, kind: 'de-fr', prompt: it.de,
      answers: [it.fr, ...(it.alt ?? [])], speak: it.fr, note: it.note, lesson,
    },
    {
      id: `${base}:fd`, deck, kind: 'fr-de', prompt: it.fr,
      answers: [it.de, ...(it.deAlt ?? [])], speak: it.fr, note: it.note, lesson,
    },
  ]
}

export function conjCards(verb: string, tense: TenseId, lesson?: number): CardDef[] {
  const v = VERBS[verb]
  return formsOf(verb, tense).map((form, person) => {
    const variants = expandForm(form)
    const pron = pronounFor(person, variants[0])
    const pronouns = pron === "j'" ? ["j'"] : PERSONS[person].split(' / ')
    const withPron = (f: string, p = pronouns[0]) => (p === "j'" ? `j'${f}` : `${p} ${f}`)
    return {
      id: `c:${slug(verb)}:${tense}:${person}`,
      deck: 'conj' as const,
      kind: 'conj' as const,
      prompt: `${pron === "j'" ? 'je' : PERSONS[person]} — ?`,
      answers: [form, ...variants.filter((x) => x !== form), ...variants.flatMap((f) => pronouns.map((p) => withPron(f, p)))],
      speak: withPron(variants[0]),
      note: v.note,
      lesson,
      conj: { verb, meaning: v.de, tense, person },
    }
  })
}

export function numberCards(n: number, lesson?: number): CardDef[] {
  return [
    { id: `n:${n}:read`, deck: 'numbers', kind: 'num-read', prompt: formatNumber(n), answers: numberSolutions(n), speak: frenchNumber(n), lesson },
    { id: `n:${n}:listen`, deck: 'numbers', kind: 'num-listen', prompt: '', answers: n >= 10000 ? [formatNumber(n), String(n)] : [String(n)], speak: frenchNumber(n), lesson },
  ]
}

export function lessonCards(l: Lesson): CardDef[] {
  const out: CardDef[] = []
  for (const it of l.vocab) out.push(...itemCards(it, 'vocab', l.id))
  for (const it of l.phrases) out.push(...itemCards(it, 'phrase', l.id))
  for (const [verb, tense] of l.verbs ?? []) out.push(...conjCards(verb, tense, l.id))
  if (l.numberCards) for (const n of l.numberCards) out.push(...numberCards(n, l.id))
  else if (l.numbers) for (let n = l.numbers[0]; n <= l.numbers[1]; n++) out.push(...numberCards(n, l.id))
  return out
}

let builtin: Map<string, CardDef> | null = null
export function builtinCards(): Map<string, CardDef> {
  if (!builtin) {
    builtin = new Map()
    for (const l of LESSONS) for (const c of lessonCards(l)) if (!builtin.has(c.id)) builtin.set(c.id, c)
  }
  return builtin
}

export const tenseLabel = (t: TenseId) => TENSES[t]

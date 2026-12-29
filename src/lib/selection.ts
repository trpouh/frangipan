// Selecting words in a reading text: one word, or several neighbouring ones as a phrase.
import type { StoryPart } from '../data/types'

/** Positions of the first and last selected word in the parts of one text. */
export interface Selection {
  story: number
  from: number
  to: number
}

const next = (parts: StoryPart[], i: number, step: 1 | -1) => {
  let n = i + step
  while (parts[n] && !parts[n].de) n += step
  return parts[n] ? n : -1
}

/** A tap next to the selection extends it, a tap on its end shortens it, any other tap starts again. */
export function tapWord(parts: StoryPart[], sel: Selection | null, story: number, i: number): Selection | null {
  const single = { story, from: i, to: i }
  if (!sel || sel.story !== story) return single
  const { from, to } = sel
  if (from === to && i === from) return null
  if (i === from) return { story, from: next(parts, from, 1), to }
  if (i === to) return { story, from, to: next(parts, to, -1) }
  if (i === next(parts, from, -1)) return { story, from: i, to }
  if (i === next(parts, to, 1)) return { story, from, to: i }
  return single
}

/** The meaning without remarks: „er; hier: es (maskulin)“ → „es“. Empty if there is only a remark. */
export function shortMeaning(de: string) {
  const here = de.match(/hier(?: \([^)]*\))?: (.+)$/)
  return (here ? here[1] : de).replace(/\s*\([^)]*\)/g, '').trim()
}

export interface Picked {
  text: string
  /** as shown below the text */
  meaning: string
  /** suggestion for the German side of a card */
  de: string
  py?: string
  phrase: boolean
  /** verbs in the selection with the position of their form, each verb once */
  verbs: { key: string; tense: NonNullable<StoryPart['verb']>['tense']; part: number }[]
}

export function picked(parts: StoryPart[], { from, to }: Selection): Picked {
  const range = parts.slice(from, to + 1)
  const words = range.filter((p) => p.de)
  let text = range.map((p) => p.t).join('').replace(/\s*\n[–-]?\s*/g, ' ').replace(/[«»“”]\s*|\s+(?=»)/g, '').replace(/\s+/g, ' ').trim()
  // no capital letter just because the word starts a sentence; names keep theirs
  const before = parts[from - 1]?.t
  const name = /\((Name|Stadt)\)/.test(words[0].de!) || words[0].de!.startsWith(words[0].t)
  if ((from === 0 || /[.!?…:«“\n–¿¡]\s*$/.test(before ?? '')) && !name) text = text[0].toLowerCase() + text.slice(1)
  const verbs: Picked['verbs'] = []
  range.forEach((p, i) => {
    if (p.verb && !verbs.some((v) => v.key === p.verb!.key)) verbs.push({ ...p.verb, part: from + i })
  })
  const phrase = words.length > 1
  return {
    text,
    phrase,
    meaning: phrase ? words.map((p) => shortMeaning(p.de!)).filter(Boolean).join(' · ') : words[0].de!,
    de: words.map((p) => shortMeaning(p.de!)).filter(Boolean).join(' '),
    ...(words.some((p) => p.py) ? { py: words.map((p) => p.py).join(' ') } : {}),
    verbs,
  }
}

const PRONOUNS: Record<string, number> = {
  "j'": 0, je: 0, yo: 0, tu: 1, tú: 1, il: 2, elle: 2, on: 2, él: 2, ella: 2,
  nous: 3, nosotros: 3, vous: 4, vosotros: 4, ils: 5, elles: 5, ellos: 5, ellas: 5,
}

/** Which person the form in the text is (« achète » can be je or il), -1 if the form is not in the table. */
export function personInText(parts: StoryPart[], part: number, forms: string[][]) {
  const norm = (s: string) => s.toLowerCase().replace(/’/g, "'")
  const fits = forms.flatMap((f, i) => (f.includes(norm(parts[part].t)) ? [i] : []))
  const before = next(parts, part, -1)
  const pronoun = before < 0 ? undefined : PRONOUNS[norm(parts[before].t)]
  if (pronoun !== undefined && fits.includes(pronoun)) return pronoun
  return fits.includes(2) ? 2 : fits.at(-1) ?? -1
}

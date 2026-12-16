import { course, type Course } from '../course'
import type { TenseId, Verb } from './types'

const ALLER = ['vais', 'vas', 'va', 'allons', 'allez', 'vont']

/** French futur proche = aller (présent) + infinitive */
const futur = (v: Verb) => {
  if (v.inf.startsWith('se ')) {
    const base = v.inf.slice(3)
    return ALLER.map((a, i) => `${a} ${['me ', 'te ', 'se ', 'nous ', 'vous ', 'se '][i]}${base}`)
  }
  return ALLER.map((a) => `${a} ${v.inf}`)
}

export function formsOf(verb: string, tense: TenseId, c: Course = course()): string[] {
  const v = c.verbs[verb]
  const f = tense === 'present' ? v.present : tense === 'passe' ? v.passe : c.id === 'fr' ? futur(v) : undefined
  if (!f) throw new Error(`no ${tense} for ${verb}`)
  return f
}

/** The pronoun shown for a form; French je becomes "j'" before vowels / mute h. */
export function pronounFor(person: number, form: string, c: Course = course()) {
  if (c.id === 'fr' && person === 0 && /^[aeéèêiouh]/i.test(form)) return "j'"
  return c.persons[person]
}

/** Expand "allé(e)(s)" style forms into all accepted variants. */
export function expandForm(form: string): string[] {
  const m = form.match(/\(([^)]+)\)/)
  if (!m) return [form]
  const before = form.slice(0, m.index!), after = form.slice(m.index! + m[0].length)
  return [...expandForm(before + after), ...expandForm(before + m[1] + after)]
}

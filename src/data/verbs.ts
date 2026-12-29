import { course, type Course } from '../course'
import { futurProche } from './forms'
import type { TenseId } from './types'

export { expandForm } from './forms'

export function formsOf(verb: string, tense: TenseId, c: Course = course()): string[] {
  const v = c.verbs[verb]
  const f = tense === 'present' ? v.present : tense === 'passe' ? v.passe : c.id === 'fr' ? futurProche(v) : undefined
  if (!f) throw new Error(`no ${tense} for ${verb}`)
  return f
}

/** The pronoun shown for a form; French je becomes "j'" before vowels / mute h. */
export function pronounFor(person: number, form: string, c: Course = course()) {
  if (c.id === 'fr' && person === 0 && /^[aeéèêiouh]/i.test(form)) return "j'"
  return c.persons[person]
}

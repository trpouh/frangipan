// Lesson helpers. The lessons themselves are in content/<lang>/lessons/*.yaml.
import { course } from '../course'
import type { Lesson, TenseId } from './types'
import type { SentenceOpts } from '../lib/sentence'

/** Position shown to the user (1-based). */
export const lessonNo = (l: Lesson, lessons = course().lessons) => lessons.indexOf(l) + 1

export const lessonById = (id: number) => course().lessons.find((l) => l.id === id)

/** What the (French) random-sentence generator may use, given the finished lessons. */
export function sentenceOptsFor(ls: Lesson[]): SentenceOpts {
  const verbs = new Set(['être', 'avoir'])
  const tenses = new Set<TenseId>(['present'])
  for (const l of ls) for (const [v, t] of l.verbs ?? []) { verbs.add(v); tenses.add(t) }
  // passé composé / futur proche sentences also use the vocab verbs of those lessons
  if (tenses.has('passe')) ['manger', 'acheter', 'voir'].forEach((v) => verbs.add(v))
  const negation = ls.some((l) => l.grammar?.some((g) => g.title.startsWith('Verneinung')))
  return { verbs: [...verbs], tenses: [...tenses], negation }
}

// Verb forms without any dependency on the active course, so that the content loader can use them too.
import type { Verb } from './types'

const ALLER = ['vais', 'vas', 'va', 'allons', 'allez', 'vont']

/** French futur proche = aller (présent) + infinitive */
export const futurProche = (v: Verb) => {
  if (v.inf.startsWith('se ')) {
    const base = v.inf.slice(3)
    return ALLER.map((a, i) => `${a} ${['me ', 'te ', 'se ', 'nous ', 'vous ', 'se '][i]}${base}`)
  }
  return ALLER.map((a) => `${a} ${v.inf}`)
}

/** Expand "allé(e)(s)" style forms into all accepted variants. */
export function expandForm(form: string): string[] {
  const m = form.match(/\(([^)]+)\)/)
  if (!m) return [form]
  const before = form.slice(0, m.index!), after = form.slice(m.index! + m[0].length)
  return [...expandForm(before + after), ...expandForm(before + m[1] + after)]
}

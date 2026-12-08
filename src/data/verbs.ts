import type { TenseId } from './types'

export interface Verb {
  inf: string
  de: string
  present: string[]
  passe?: string[]
  note?: string
}

export const PERSONS = ['je', 'tu', 'il / elle', 'nous', 'vous', 'ils / elles']

export const TENSES: Record<TenseId, string> = {
  present: 'Présent',
  passe: 'Passé composé',
}

const pc = (aux: string[], part: string) => aux.map((a) => `${a} ${part}`)
const AVOIR = ['ai', 'as', 'a', 'avons', 'avez', 'ont']

export const VERBS: Record<string, Verb> = {
  être: { inf: 'être', de: 'sein', present: ['suis', 'es', 'est', 'sommes', 'êtes', 'sont'], passe: pc(AVOIR, 'été') },
  avoir: { inf: 'avoir', de: 'haben', present: AVOIR, passe: pc(AVOIR, 'eu') },
  aller: {
    inf: 'aller', de: 'gehen, fahren',
    present: ['vais', 'vas', 'va', 'allons', 'allez', 'vont'],
    passe: ['suis allé(e)', 'es allé(e)', 'est allé(e)', 'sommes allé(e)s', 'êtes allé(e)(s)', 'sont allé(e)s'],
    note: 'Passé composé mit être – das Partizip richtet sich nach dem Subjekt.',
  },
  faire: { inf: 'faire', de: 'machen, tun', present: ['fais', 'fais', 'fait', 'faisons', 'faites', 'font'], passe: pc(AVOIR, 'fait'), note: 'vous faites – nicht « faisez ».' },
  prendre: {
    inf: 'prendre', de: 'nehmen',
    present: ['prends', 'prends', 'prend', 'prenons', 'prenez', 'prennent'],
    passe: pc(AVOIR, 'pris'),
    note: 'Nur ein n bei nous/vous, doppeltes nn erst bei ils prennent.',
  },
  vouloir: { inf: 'vouloir', de: 'wollen', present: ['veux', 'veux', 'veut', 'voulons', 'voulez', 'veulent'], note: 'Höflich bestellen: je voudrais (Konditional).' },
  pouvoir: { inf: 'pouvoir', de: 'können', present: ['peux', 'peux', 'peut', 'pouvons', 'pouvez', 'peuvent'] },
  parler: { inf: 'parler', de: 'sprechen', present: ['parle', 'parles', 'parle', 'parlons', 'parlez', 'parlent'], note: 'Regelmäßiges Verb auf -er: -e, -es, -e, -ons, -ez, -ent.' },
  habiter: { inf: 'habiter', de: 'wohnen', present: ['habite', 'habites', 'habite', 'habitons', 'habitez', 'habitent'] },
  venir: { inf: 'venir', de: 'kommen', present: ['viens', 'viens', 'vient', 'venons', 'venez', 'viennent'] },
  manger: { inf: 'manger', de: 'essen', present: ['mange', 'manges', 'mange', 'mangeons', 'mangez', 'mangent'], passe: pc(AVOIR, 'mangé'), note: 'nous mangeons – das e bleibt, damit das g weich klingt.' },
  finir: { inf: 'finir', de: 'beenden', present: ['finis', 'finis', 'finit', 'finissons', 'finissez', 'finissent'], passe: pc(AVOIR, 'fini') },
}

export function formsOf(verb: string, tense: TenseId): string[] {
  const v = VERBS[verb]
  const f = tense === 'present' ? v.present : v.passe
  if (!f) throw new Error(`no ${tense} for ${verb}`)
  return f
}

/** "j'" before vowels / mute h, otherwise the pronoun. */
export function pronounFor(person: number, form: string) {
  if (person === 0 && /^[aeéèêiouh]/i.test(form)) return "j'"
  return PERSONS[person]
}

/** Expand "allé(e)(s)" style forms into all accepted variants. */
export function expandForm(form: string): string[] {
  const m = form.match(/\(([^)]+)\)/)
  if (!m) return [form]
  const before = form.slice(0, m.index!), after = form.slice(m.index! + m[0].length)
  return [...expandForm(before + after), ...expandForm(before + m[1] + after)]
}

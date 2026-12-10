import type { TenseId } from './types'

export interface Verb {
  inf: string
  de: string
  present: string[]
  passe?: string[]
  /** futur proche is generated from aller + infinitive */
  note?: string
}

export const PERSONS = ['je', 'tu', 'il / elle', 'nous', 'vous', 'ils / elles']

export const TENSES: Record<TenseId, string> = {
  present: 'Présent',
  passe: 'Passé composé',
  futur: 'Futur proche',
}

const pc = (aux: string[], part: string) => aux.map((a) => `${a} ${part}`)
const AVOIR = ['ai', 'as', 'a', 'avons', 'avez', 'ont']
const ETRE = ['suis', 'es', 'est', 'sommes', 'êtes', 'sont']
const ALLER = ['vais', 'vas', 'va', 'allons', 'allez', 'vont']
/** passé composé with être: participle agrees with the subject */
const pcEtre = (part: string) => ETRE.map((a, i) => `${a} ${part}${['(e)', '(e)', '(e)', '(e)s', '(e)(s)', '(e)s'][i]}`)
/** regular -er verb: stem + endings */
const er = (stem: string) => ['e', 'es', 'e', 'ons', 'ez', 'ent'].map((e) => stem + e)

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
  finir: { inf: 'finir', de: 'beenden', present: ['finis', 'finis', 'finit', 'finissons', 'finissez', 'finissent'], passe: pc(AVOIR, 'fini'), note: 'Verben auf -ir wie finir: nous fin-iss-ons – das -iss- kommt im Plural dazu.' },
  aimer: { inf: 'aimer', de: 'lieben, mögen', present: er('aim'), passe: pc(AVOIR, 'aimé'), note: 'Regelmäßig auf -er. je → j’aime.' },
  travailler: { inf: 'travailler', de: 'arbeiten', present: er('travaill'), passe: pc(AVOIR, 'travaillé') },
  regarder: { inf: 'regarder', de: 'ansehen, schauen', present: er('regard'), passe: pc(AVOIR, 'regardé') },
  acheter: {
    inf: 'acheter', de: 'kaufen',
    present: ['achète', 'achètes', 'achète', 'achetons', 'achetez', 'achètent'],
    passe: pc(AVOIR, 'acheté'),
    note: 'Accent grave (è) überall außer bei nous und vous.',
  },
  devoir: { inf: 'devoir', de: 'müssen', present: ['dois', 'dois', 'doit', 'devons', 'devez', 'doivent'], passe: pc(AVOIR, 'dû'), note: 'Nach devoir, pouvoir, vouloir folgt der Infinitiv: Je dois partir.' },
  savoir: { inf: 'savoir', de: 'wissen', present: ['sais', 'sais', 'sait', 'savons', 'savez', 'savent'], passe: pc(AVOIR, 'su') },
  voir: { inf: 'voir', de: 'sehen', present: ['vois', 'vois', 'voit', 'voyons', 'voyez', 'voient'], passe: pc(AVOIR, 'vu') },
  dire: { inf: 'dire', de: 'sagen', present: ['dis', 'dis', 'dit', 'disons', 'dites', 'disent'], passe: pc(AVOIR, 'dit'), note: 'vous dites – wie vous faites und vous êtes.' },
  boire: { inf: 'boire', de: 'trinken', present: ['bois', 'bois', 'boit', 'buvons', 'buvez', 'boivent'], passe: pc(AVOIR, 'bu') },
  partir: { inf: 'partir', de: 'abfahren, weggehen', present: ['pars', 'pars', 'part', 'partons', 'partez', 'partent'], passe: pcEtre('parti'), note: 'Passé composé mit être.' },
  sortir: { inf: 'sortir', de: 'ausgehen', present: ['sors', 'sors', 'sort', 'sortons', 'sortez', 'sortent'], passe: pcEtre('sorti'), note: 'Passé composé mit être.' },
  dormir: { inf: 'dormir', de: 'schlafen', present: ['dors', 'dors', 'dort', 'dormons', 'dormez', 'dorment'], passe: pc(AVOIR, 'dormi') },
  lire: { inf: 'lire', de: 'lesen', present: ['lis', 'lis', 'lit', 'lisons', 'lisez', 'lisent'], passe: pc(AVOIR, 'lu') },
  écrire: { inf: 'écrire', de: 'schreiben', present: ['écris', 'écris', 'écrit', 'écrivons', 'écrivez', 'écrivent'], passe: pc(AVOIR, 'écrit') },
  mettre: { inf: 'mettre', de: 'legen, anziehen', present: ['mets', 'mets', 'met', 'mettons', 'mettez', 'mettent'], passe: pc(AVOIR, 'mis') },
  arriver: { inf: 'arriver', de: 'ankommen', present: er('arriv'), passe: pcEtre('arrivé'), note: 'Passé composé mit être (Bewegung: aller, venir, arriver, partir …).' },
  rester: { inf: 'rester', de: 'bleiben', present: er('rest'), passe: pcEtre('resté'), note: 'Passé composé mit être.' },
  se_lever: {
    inf: 'se lever', de: 'aufstehen',
    present: ['me lève', 'te lèves', 'se lève', 'nous levons', 'vous levez', 'se lèvent'],
    passe: ['me suis levé(e)', "t'es levé(e)", "s'est levé(e)", 'nous sommes levé(e)s', 'vous êtes levé(e)(s)', 'se sont levé(e)s'],
    note: 'Reflexiv: das Pronomen (me, te, se …) steht vor dem Verb. Passé composé immer mit être.',
  },
}

// venir: passé composé with être
VERBS.venir.passe = pcEtre('venu')
VERBS.parler.passe = pc(AVOIR, 'parlé')
VERBS.habiter.passe = pc(AVOIR, 'habité')
VERBS.vouloir.passe = pc(AVOIR, 'voulu')
VERBS.pouvoir.passe = pc(AVOIR, 'pu')

/** futur proche = aller (présent) + infinitive */
const futur = (v: Verb) => {
  if (v.inf.startsWith('se ')) {
    const base = v.inf.slice(3)
    return ALLER.map((a, i) => `${a} ${['me ', 'te ', 'se ', 'nous ', 'vous ', 'se '][i]}${base}`)
  }
  return ALLER.map((a) => `${a} ${v.inf}`)
}

export function formsOf(verb: string, tense: TenseId): string[] {
  const v = VERBS[verb]
  const f = tense === 'present' ? v.present : tense === 'passe' ? v.passe : futur(v)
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

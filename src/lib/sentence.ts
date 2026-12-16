// Random sentence generator: subject + conjugated verb + complement, in présent / passé composé /
// futur proche, optionally negated – with a matching German translation.
import { COURSES } from '../course'
import { expandForm, formsOf } from '../data/verbs'
import type { Everyday, Exercise, TenseId } from '../data/types'
import { shuffle } from './check'

// the generator knows French grammar only
const FR = COURSES.fr
const { verbs: VERBS, tenses: TENSES, everyday: EVERYDAY } = FR

interface Subject { fr: string; de: string; p: number; fem?: boolean }

const SUBJECTS: Subject[] = [
  { fr: 'je', de: 'ich', p: 0 },
  { fr: 'tu', de: 'du', p: 1 },
  { fr: 'il', de: 'er', p: 2 },
  { fr: 'elle', de: 'sie', p: 2, fem: true },
  { fr: 'Marie', de: 'Marie', p: 2, fem: true },
  { fr: 'Paul', de: 'Paul', p: 2 },
  { fr: 'nous', de: 'wir', p: 3 },
  { fr: 'vous', de: 'ihr', p: 4 },
  { fr: 'ils', de: 'sie', p: 5 },
  { fr: 'elles', de: 'sie', p: 5, fem: true },
  { fr: 'mes parents', de: 'meine Eltern', p: 5 },
]

/** German verb: present forms (ich … sie), infinitive, participle, Perfekt auxiliary */
interface DeVerb { pres: string[]; inf: string; part?: string; aux?: 'haben' | 'sein' }

const DE_AUX = {
  haben: ['habe', 'hast', 'hat', 'haben', 'habt', 'haben'],
  sein: ['bin', 'bist', 'ist', 'sind', 'seid', 'sind'],
  werden: ['werde', 'wirst', 'wird', 'werden', 'werdet', 'werden'],
}

const g = (stem: string, part: string, aux: 'haben' | 'sein' = 'haben', inf = stem + 'en'): DeVerb =>
  ({ pres: ['e', 'st', 't', 'en', 't', 'en'].map((e) => stem + e), inf, part, aux })

interface Template {
  verb: string
  de: DeVerb
  /** French complement: affirmative / negated */
  fr: string
  frNeg?: string
  /** German complement: affirmative / negated (negation word included) */
  dc: string
  dcNeg: string
  /** adjective complement that agrees with the subject (être) */
  adj?: boolean
  tenses?: TenseId[]
  explainNeg?: string
}

const PAS_DE = 'Nach der Verneinung wird un / une / du / de la zu « de » (vor Vokal « d’ »).'

const T: Template[] = [
  { verb: 'être', de: { pres: DE_AUX.sein, inf: 'sein', part: 'gewesen', aux: 'sein' }, fr: 'fatigué', dc: 'müde', dcNeg: 'nicht müde', adj: true },
  { verb: 'être', de: { pres: DE_AUX.sein, inf: 'sein', part: 'gewesen', aux: 'sein' }, fr: 'content', dc: 'froh', dcNeg: 'nicht froh', adj: true },
  { verb: 'avoir', de: { pres: DE_AUX.haben, inf: 'haben', part: 'gehabt' }, fr: 'un chien', frNeg: 'de chien', dc: 'einen Hund', dcNeg: 'keinen Hund', explainNeg: PAS_DE },
  { verb: 'avoir', de: { pres: DE_AUX.haben, inf: 'haben', part: 'gehabt' }, fr: 'une voiture', frNeg: 'de voiture', dc: 'ein Auto', dcNeg: 'kein Auto', explainNeg: PAS_DE },
  { verb: 'parler', de: { pres: ['spreche', 'sprichst', 'spricht', 'sprechen', 'sprecht', 'sprechen'], inf: 'sprechen', part: 'gesprochen' }, fr: 'français', dc: 'Französisch', dcNeg: 'nicht Französisch' },
  { verb: 'habiter', de: g('wohn', 'gewohnt'), fr: 'à Paris', dc: 'in Paris', dcNeg: 'nicht in Paris' },
  { verb: 'travailler', de: { ...g('arbeit', 'gearbeitet'), pres: ['arbeite', 'arbeitest', 'arbeitet', 'arbeiten', 'arbeitet', 'arbeiten'] }, fr: 'à Vienne', dc: 'in Wien', dcNeg: 'nicht in Wien' },
  { verb: 'aimer', de: { pres: ['mag', 'magst', 'mag', 'mögen', 'mögt', 'mögen'], inf: 'mögen' }, fr: 'le chocolat', dc: 'Schokolade', dcNeg: 'keine Schokolade', tenses: ['present'], explainNeg: 'Nach aimer bleibt der bestimmte Artikel auch in der Verneinung: je n’aime pas le chocolat.' },
  { verb: 'regarder', de: g('schau', 'geschaut'), fr: 'le match', dc: 'das Spiel', dcNeg: 'das Spiel nicht' },
  { verb: 'manger', de: { pres: ['esse', 'isst', 'isst', 'essen', 'esst', 'essen'], inf: 'essen', part: 'gegessen' }, fr: 'une pomme', frNeg: 'de pomme', dc: 'einen Apfel', dcNeg: 'keinen Apfel', explainNeg: PAS_DE },
  { verb: 'manger', de: { pres: ['esse', 'isst', 'isst', 'essen', 'esst', 'essen'], inf: 'essen', part: 'gegessen' }, fr: 'du fromage', frNeg: 'de fromage', dc: 'Käse', dcNeg: 'keinen Käse', explainNeg: PAS_DE },
  { verb: 'acheter', de: g('kauf', 'gekauft'), fr: 'du pain', frNeg: 'de pain', dc: 'Brot', dcNeg: 'kein Brot', explainNeg: PAS_DE },
  { verb: 'acheter', de: g('kauf', 'gekauft'), fr: 'un livre', frNeg: 'de livre', dc: 'ein Buch', dcNeg: 'kein Buch', explainNeg: PAS_DE },
  { verb: 'boire', de: { pres: ['trinke', 'trinkst', 'trinkt', 'trinken', 'trinkt', 'trinken'], inf: 'trinken', part: 'getrunken' }, fr: 'un café', frNeg: 'de café', dc: 'einen Kaffee', dcNeg: 'keinen Kaffee', explainNeg: PAS_DE },
  { verb: 'boire', de: { pres: ['trinke', 'trinkst', 'trinkt', 'trinken', 'trinkt', 'trinken'], inf: 'trinken', part: 'getrunken' }, fr: "de l'eau", frNeg: "d'eau", dc: 'Wasser', dcNeg: 'kein Wasser', explainNeg: PAS_DE },
  { verb: 'prendre', de: { pres: ['nehme', 'nimmst', 'nimmt', 'nehmen', 'nehmt', 'nehmen'], inf: 'nehmen', part: 'genommen' }, fr: 'le train', dc: 'den Zug', dcNeg: 'den Zug nicht' },
  { verb: 'faire', de: g('mach', 'gemacht'), fr: 'un gâteau', frNeg: 'de gâteau', dc: 'einen Kuchen', dcNeg: 'keinen Kuchen', explainNeg: PAS_DE },
  { verb: 'aller', de: { pres: ['gehe', 'gehst', 'geht', 'gehen', 'geht', 'gehen'], inf: 'gehen', part: 'gegangen', aux: 'sein' }, fr: 'au cinéma', dc: 'ins Kino', dcNeg: 'nicht ins Kino' },
  { verb: 'aller', de: { pres: ['fahre', 'fährst', 'fährt', 'fahren', 'fahrt', 'fahren'], inf: 'fahren', part: 'gefahren', aux: 'sein' }, fr: 'à Lyon', dc: 'nach Lyon', dcNeg: 'nicht nach Lyon' },
  { verb: 'venir', de: { pres: ['komme', 'kommst', 'kommt', 'kommen', 'kommt', 'kommen'], inf: 'kommen', part: 'gekommen', aux: 'sein' }, fr: 'à la fête', dc: 'zur Party', dcNeg: 'nicht zur Party' },
  { verb: 'rester', de: { pres: ['bleibe', 'bleibst', 'bleibt', 'bleiben', 'bleibt', 'bleiben'], inf: 'bleiben', part: 'geblieben', aux: 'sein' }, fr: 'à la maison', dc: 'zu Hause', dcNeg: 'nicht zu Hause' },
  { verb: 'partir', de: { pres: ['fahre', 'fährst', 'fährt', 'fahren', 'fahrt', 'fahren'], inf: 'fahren', part: 'gefahren', aux: 'sein' }, fr: 'en vacances', dc: 'in den Urlaub', dcNeg: 'nicht in den Urlaub' },
  { verb: 'finir', de: { pres: ['beende', 'beendest', 'beendet', 'beenden', 'beendet', 'beenden'], inf: 'beenden', part: 'beendet' }, fr: 'le travail', dc: 'die Arbeit', dcNeg: 'die Arbeit nicht' },
  { verb: 'voir', de: { pres: ['sehe', 'siehst', 'sieht', 'sehen', 'seht', 'sehen'], inf: 'sehen', part: 'gesehen' }, fr: 'le film', dc: 'den Film', dcNeg: 'den Film nicht' },
  { verb: 'lire', de: { pres: ['lese', 'liest', 'liest', 'lesen', 'lest', 'lesen'], inf: 'lesen', part: 'gelesen' }, fr: 'le journal', dc: 'die Zeitung', dcNeg: 'die Zeitung nicht' },
  { verb: 'écrire', de: g('schreib', 'geschrieben'), fr: 'une lettre', frNeg: 'de lettre', dc: 'einen Brief', dcNeg: 'keinen Brief', explainNeg: PAS_DE },
  { verb: 'dire', de: g('sag', 'gesagt'), fr: 'la vérité', dc: 'die Wahrheit', dcNeg: 'die Wahrheit nicht' },
  { verb: 'dormir', de: { pres: ['schlafe', 'schläfst', 'schläft', 'schlafen', 'schlaft', 'schlafen'], inf: 'schlafen', part: 'geschlafen' }, fr: 'bien', dc: 'gut', dcNeg: 'nicht gut', tenses: ['present'] },
  { verb: 'vouloir', de: { pres: ['will', 'willst', 'will', 'wollen', 'wollt', 'wollen'], inf: 'wollen' }, fr: 'partir', dc: 'gehen', dcNeg: 'nicht gehen', tenses: ['present'], explainNeg: 'Modalverb + Infinitiv: ne … pas umschließt nur das konjugierte Verb.' },
  { verb: 'pouvoir', de: { pres: ['kann', 'kannst', 'kann', 'können', 'könnt', 'können'], inf: 'können' }, fr: 'venir', dc: 'kommen', dcNeg: 'nicht kommen', tenses: ['present'], explainNeg: 'Modalverb + Infinitiv: ne … pas umschließt nur das konjugierte Verb.' },
  { verb: 'devoir', de: { pres: ['muss', 'musst', 'muss', 'müssen', 'müsst', 'müssen'], inf: 'müssen' }, fr: 'travailler', dc: 'arbeiten', dcNeg: 'nicht arbeiten', tenses: ['present'] },
  { verb: 'savoir', de: { pres: ['kann', 'kannst', 'kann', 'können', 'könnt', 'können'], inf: 'können' }, fr: 'nager', dc: 'schwimmen', dcNeg: 'nicht schwimmen', tenses: ['present'] },
]

/** Quantity words (très, trop de …) as complements – only used when fillers are on. */
const ESSEN = T.find((t) => t.verb === 'manger')!.de
const TRINKEN = T.find((t) => t.verb === 'boire')!.de
const ARBEITEN = T.find((t) => t.verb === 'travailler')!.de
const QUANTITY: Template[] = [
  { verb: 'manger', de: ESSEN, fr: 'trop de fromage', dc: 'zu viel Käse', dcNeg: 'nicht zu viel Käse' },
  { verb: 'boire', de: TRINKEN, fr: "beaucoup d'eau", dc: 'viel Wasser', dcNeg: 'nicht viel Wasser' },
  { verb: 'acheter', de: g('kauf', 'gekauft'), fr: 'trop de pain', dc: 'zu viel Brot', dcNeg: 'nicht zu viel Brot' },
  { verb: 'avoir', de: { pres: DE_AUX.haben, inf: 'haben', part: 'gehabt' }, fr: 'beaucoup de travail', dc: 'viel Arbeit', dcNeg: 'nicht viel Arbeit' },
  { verb: 'avoir', de: { pres: DE_AUX.haben, inf: 'haben', part: 'gehabt' }, fr: 'assez de temps', dc: 'genug Zeit', dcNeg: 'nicht genug Zeit' },
  { verb: 'travailler', de: ARBEITEN, fr: 'trop', dc: 'zu viel', dcNeg: 'nicht zu viel', tenses: ['present'] },
  { verb: 'travailler', de: ARBEITEN, fr: 'beaucoup', dc: 'viel', dcNeg: 'nicht viel', tenses: ['present'] },
]

/**
 * A small everyday word added to a generated sentence.
 * degree: before adjective/bien · mid: after the conjugated verb · end: at the end ·
 * neg: replaces « pas » · open: sentence opener · tag: « …, non ? » · frame: main clause before it (que / qui)
 */
interface Filler {
  kind: 'degree' | 'mid' | 'end' | 'neg' | 'open' | 'tag' | 'frame'
  fr: string
  de: string
  /** other accepted French words */
  or?: string[]
  verbs?: string[]
  tenses?: TenseId[]
  /** opener after which German keeps its normal word order */
  noInv?: boolean
  /** may also be used in negated sentences */
  negOk?: boolean
}

const FILLERS: Filler[] = [
  { kind: 'degree', fr: 'très', de: 'sehr', negOk: true },
  { kind: 'degree', fr: 'vraiment', de: 'wirklich', negOk: true },
  { kind: 'degree', fr: 'trop', de: 'zu', verbs: ['être'], negOk: true },
  { kind: 'degree', fr: 'assez', de: 'ziemlich', or: ['plutôt'] },
  { kind: 'degree', fr: 'un peu', de: 'ein bisschen', verbs: ['être'] },
  { kind: 'mid', fr: 'aussi', de: 'auch' },
  { kind: 'mid', fr: 'quand même', de: 'trotzdem' },
  { kind: 'mid', fr: 'souvent', de: 'oft', tenses: ['present', 'passe'], verbs: ['être', 'manger', 'boire', 'regarder', 'acheter', 'aller', 'prendre', 'lire', 'rester'] },
  { kind: 'mid', fr: 'toujours', de: 'immer', tenses: ['present'], verbs: ['être', 'manger', 'boire', 'prendre', 'dire', 'dormir'] },
  { kind: 'mid', fr: 'déjà', de: 'schon', tenses: ['passe'], verbs: ['manger', 'boire', 'voir', 'lire', 'écrire', 'finir', 'acheter', 'partir', 'faire'] },
  { kind: 'mid', fr: 'peut-être', de: 'vielleicht', tenses: ['futur'] },
  { kind: 'mid', fr: 'vraiment', de: 'wirklich', tenses: ['present'], verbs: ['aimer', 'vouloir', 'pouvoir', 'devoir'] },
  { kind: 'end', fr: 'maintenant', de: 'jetzt', tenses: ['present'], verbs: ['être', 'avoir', 'habiter', 'travailler', 'vouloir', 'pouvoir', 'devoir'] },
  { kind: 'neg', fr: 'jamais', de: 'nie', tenses: ['present', 'passe'], verbs: ['être', 'manger', 'boire', 'regarder', 'prendre', 'aller', 'lire', 'acheter', 'dire'] },
  { kind: 'neg', fr: 'plus', de: 'nicht mehr', tenses: ['present'], verbs: ['être', 'avoir', 'habiter', 'travailler', 'manger', 'boire', 'aimer', 'vouloir', 'pouvoir'] },
  { kind: 'open', fr: 'En fait,', de: 'Eigentlich', negOk: true },
  { kind: 'open', fr: 'Du coup,', de: 'Deshalb', or: ['Donc,', 'Alors,'], negOk: true },
  { kind: 'open', fr: 'Franchement,', de: 'Ehrlich gesagt', negOk: true },
  { kind: 'open', fr: 'Alors,', de: 'Also,', or: ['Donc,', 'Bon,', 'Du coup,'], noInv: true, negOk: true },
  { kind: 'open', fr: 'Heureusement,', de: 'Zum Glück', negOk: true },
  { kind: 'open', fr: 'Malheureusement,', de: 'Leider', negOk: true },
  { kind: 'open', fr: "D'habitude,", de: 'Normalerweise', or: ['Normalement,'], tenses: ['present'], negOk: true, verbs: ['manger', 'boire', 'regarder', 'prendre', 'lire', 'travailler', 'dormir', 'dire', 'être'] },
  { kind: 'tag', fr: 'non ?', de: 'oder?', or: ['hein ?', "n'est-ce pas ?"] },
  { kind: 'frame', fr: 'Je pense que', de: 'Ich denke, dass', or: ['Je crois que', 'Je trouve que'], negOk: true },
  { kind: 'frame', fr: 'Je crois que', de: 'Ich glaube, dass', or: ['Je pense que'], negOk: true },
  { kind: 'frame', fr: 'Je sais que', de: 'Ich weiß, dass', negOk: true },
  { kind: 'frame', fr: "J'ai un ami qui", de: 'Ich habe einen Freund, der', negOk: true },
  { kind: 'frame', fr: "J'ai une amie qui", de: 'Ich habe eine Freundin, die', negOk: true },
  { kind: 'frame', fr: "Je connais quelqu'un qui", de: 'Ich kenne jemanden, der', negOk: true },
]

const DEGREE_VERBS = ['être', 'dormir']

function fillersFor(t: Template, tense: TenseId, neg: boolean) {
  return FILLERS.filter((f) =>
    (f.kind === 'neg' || !neg || f.negOk) &&
    (!f.verbs || f.verbs.includes(t.verb)) &&
    (!f.tenses || f.tenses.includes(tense)) &&
    (f.kind !== 'degree' || DEGREE_VERBS.includes(t.verb)) &&
    // « beaucoup », « trop » … already carry their own small word
    !(QUANTITY.includes(t) && ['mid', 'end', 'neg'].includes(f.kind)) &&
    !(t.fr === 'content' && ['trop', 'un peu'].includes(f.fr)))
}

/** pick the kind first, so the many openers do not crowd out très / aussi / jamais */
function pickFiller(t: Template, tense: TenseId, neg: boolean) {
  const all = fillersFor(t, tense, neg)
  const kind = pick([...new Set(all.map((f) => f.kind))])
  return pick(all.filter((f) => f.kind === kind))
}

export interface Sentence {
  fr: string
  alt: string[]
  de: string
  verb: string
  tense: TenseId
  neg: boolean
  /** the sentence with the conjugated verb words replaced by ___ */
  cloze: string
  /** the verb words that fill the gaps */
  gaps: string[][]
  explain: string
  /** the everyday word in this sentence, with its own gap text */
  filler?: { fr: string; de: string; answers: string[]; cloze: string }
}

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]
const VOWEL = /^[aeéèêiîouyhâ]/i

/** Joins tokens with French elision (je → j', ne → n', de → d'). `word` = real word used for elision. */
function join(tokens: { show: string; word: string }[]) {
  let out = ''
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i], next = tokens[i + 1]
    if (next && ['je', 'ne', 'me', 'te', 'se', 'que'].includes(t.word.toLowerCase()) && VOWEL.test(next.word)) {
      out += t.show.slice(0, -1) + "'"
      continue
    }
    out += t.show + (i < tokens.length - 1 ? ' ' : '')
  }
  return out
}

const cap = (s: string) => s[0].toUpperCase() + s.slice(1)

/** pick the agreement variant of "allé(e)(s)" for a given subject */
function agree(form: string, s: Subject) {
  const plural = s.p >= 3
  return form.replace('(e)(s)', s.fem ? 'e' : '').replace('(e)s', s.fem ? 'es' : 's').replace('(e)', s.fem ? 'e' : '')
    .replace(/(\(s\))/, plural ? 's' : '')
}

function adjective(adj: string, s: Subject) {
  return adj + (s.fem ? 'e' : '') + (s.p >= 3 ? 's' : '')
}

type Tok = { show: string; word: string }
const toks = (text: string): Tok[] => text.split(' ').map((w) => ({ show: w, word: w }))

function frSentence(t: Template, s: Subject, neg: boolean, form: string, adjForm: string, f?: Filler) {
  const comp = t.adj ? adjForm : neg && t.frNeg ? t.frNeg : t.fr
  const verbTok = toks(form)
  const fill = f ? [{ show: f.fr, word: f.fr }] : []
  const at = (k: Filler['kind']) => (f?.kind === k ? fill : [])
  const negTok = f?.kind === 'neg' ? fill : [{ show: 'pas', word: 'pas' }]
  const relative = f?.kind === 'frame' && f.fr.endsWith('qui')
  // the frame stays split into words so that « que » elides before il / elle
  const frame = f?.kind === 'frame' ? toks(f.fr) : []
  const out: Tok[] = [
    ...at('open'),
    ...frame,
    ...(relative ? [] : [{ show: s.fr, word: s.fr }]),
    // ne … pas surrounds the conjugated (first) verb word, incl. the reflexive pronoun
    ...(neg ? [{ show: 'ne', word: 'ne' }, verbTok[0], ...negTok] : [verbTok[0]]),
    ...at('mid'),
    ...verbTok.slice(1),
    ...at('degree'),
    { show: comp + (f?.kind === 'tag' ? ',' : ''), word: comp },
    ...at('end'),
    ...at('tag'),
  ]
  const end = f?.kind === 'tag' ? '' : '.'
  const fillTok = f?.kind === 'frame' ? frame[frame.length - 1] : fill[0]
  return {
    text: cap(join(out)) + end,
    toks: out,
    end,
    verbIdx: out.map((x, i) => (verbTok.includes(x) ? i : -1)).filter((i) => i >= 0),
    fillIdx: fillTok ? out.indexOf(fillTok) : -1,
  }
}

function deSentence(t: Template, s: Subject, tense: TenseId, neg: boolean, f?: Filler) {
  const p = s.p
  let comp = neg ? t.dcNeg : t.dc
  if (f?.kind === 'degree') comp = neg ? comp.replace('nicht ', `nicht ${f.de} `) : `${f.de} ${comp}`
  if (f?.kind === 'mid' || f?.kind === 'end') comp = `${f.de} ${comp}`
  if (f?.kind === 'neg') {
    if (f.fr === 'jamais') comp = `nie ${t.dc}`
    else comp = /^kein/.test(comp) ? `${comp} mehr` : comp.replace(/\bnicht\b/, 'nicht mehr')
  }
  const [fin, last] =
    tense === 'present' ? [t.de.pres[p], '']
    : tense === 'futur' ? [DE_AUX.werden[p], t.de.inf]
    : [DE_AUX[t.de.aux ?? 'haben'][p], t.de.part!]
  const line = (...w: string[]) => cap(w.filter(Boolean).join(' '))
  // German subordinate clause: conjugated verb goes to the end
  if (f?.kind === 'frame') return line(f.de, f.fr.endsWith('qui') ? '' : s.de, comp, last, fin) + '.'
  if (f?.kind === 'open' && !f.noInv) return line(f.de, fin, s.de, comp, last) + '.'
  return line(f?.kind === 'open' ? f.de : '', s.de, fin, comp, last) + (f?.kind === 'tag' ? `, ${f.de}` : '.')
}

export interface SentenceOpts { verbs?: string[]; tenses?: TenseId[]; negation?: boolean; /** add everyday words: très, trop, aussi, en fait, qui … */ fillers?: boolean }

export function availableTemplates(verbs?: string[]) {
  return T.filter((t) => VERBS[t.verb] && (!verbs || verbs.includes(t.verb)))
}

export function randomSentence(opts: SentenceOpts = {}): Sentence {
  let pool = availableTemplates(opts.verbs)
  if (!pool.length) pool = availableTemplates()
  if (opts.fillers) pool = [...pool, ...QUANTITY.filter((t) => !opts.verbs || opts.verbs.includes(t.verb))]
  const tenses = opts.tenses ?? ['present']
  const t = pick(pool)
  const ts = tenses.filter((x) => (t.tenses ?? ['present', 'passe', 'futur']).includes(x) && (x !== 'passe' || VERBS[t.verb].passe))
  const tense = ts.length ? pick(ts) : 'present'
  let s = pick(SUBJECTS)
  let neg = !!opts.negation && Math.random() < 0.35
  const filler = opts.fillers ? pickFiller(t, tense, neg) : undefined
  // « ne … jamais / plus » only after negation has been introduced
  const f = filler?.kind === 'neg' && !opts.negation ? FILLERS.find((x) => x.fr === 'aussi')! : filler
  if (f?.kind === 'neg') neg = true
  // « un ami qui … » – the relative pronoun is the subject: third person singular
  if (f?.fr.endsWith(' qui')) s = SUBJECTS.find((x) => x.fr === (f.fr.includes('amie') ? 'elle' : 'il'))!

  const raw = formsOf(t.verb, tense, FR)[s.p]
  const main = agree(raw, s)
  // je / tu / nous / vous can be either gender – accept every agreement variant
  const ambiguous = !['il', 'elle', 'ils', 'elles', 'Marie', 'Paul', 'mes parents'].includes(s.fr)
  const forms = ambiguous ? [main, ...expandForm(raw).filter((f) => f !== main)] : [main]
  const adjFor = (fem: boolean) => adjective(t.fr, { ...s, fem })
  const variants = forms.flatMap((form) => (t.adj && ambiguous ? [adjFor(false), adjFor(true)] : [adjective(t.fr, s)]).map((a) => frSentence(t, s, neg, form, a, f)))
  const first = variants[0]
  const all = [...new Set([
    ...variants.map((v) => v.text),
    ...(f?.or ?? []).flatMap((w) => variants.map((v) => v.text.replace(f!.fr, w))),
    // aussi / souvent / quand même may also stand at the end, maintenant after the verb or in front
    ...(f?.kind === 'mid' && ['aussi', 'souvent', 'quand même'].includes(f.fr)
      ? forms.flatMap((form) => (t.adj && ambiguous ? [adjFor(false), adjFor(true)] : [adjective(t.fr, s)]).map((a) => frSentence(t, s, neg, form, a, { ...f, kind: 'end' }).text))
      : []),
    ...(f?.kind === 'end' ? variants.map((v) => 'Maintenant, ' + (['Marie', 'Paul'].includes(s.fr) ? v.text : v.text[0].toLowerCase() + v.text.slice(1)).replace(' maintenant.', '.')) : []),
  ])]

  const gap = (idx: number[]) =>
    cap(join(first.toks.map((x, i) => {
      if (!idx.includes(i)) return x
      // keep punctuation (« En fait, », « non ? ») outside the gap
      return { show: '___' + (x.word.match(/(,| \?)$/)?.[0] ?? ''), word: x.word }
    }))) + first.end
  const bare = (w: string) => w.replace(/(,| \?)$/, '')
  const fillWord = f?.kind === 'frame' ? f.fr.split(' ').pop()! : f && bare(f.fr)
  const elided = fillWord === 'que' && VOWEL.test(first.toks[first.fillIdx + 1].word)
  const explain = [
    f && (f.kind === 'frame' ? `« ${f.fr} … » = ${f.de} …` + (fillWord === 'qui' ? ' Nach qui kommt direkt das Verb.' : ' que wird vor Vokal zu qu’.') : `« ${bare(f.fr)} » = ${f.de.replace(/[,?]$/, '')}.`),
    neg && `Verneinung: ne … ${f?.kind === 'neg' ? f.fr : 'pas'} umschließt das konjugierte Verb (vor Vokal n’).`,
    neg && t.explainNeg,
    tense === 'passe' && (/\(e\)/.test(raw) ? 'Passé composé mit être – das Partizip richtet sich nach dem Subjekt.' : 'Passé composé = avoir + Partizip.'),
    tense === 'futur' && 'Futur proche = aller im Präsens + Infinitiv.',
    t.adj && 'Das Adjektiv richtet sich nach dem Subjekt: +e für feminin, +s für Plural.',
  ].filter(Boolean).join(' ')

  return {
    fr: first.text,
    alt: all.slice(1),
    de: deSentence(t, s, tense, neg, f),
    verb: t.verb,
    tense,
    neg,
    cloze: gap(first.verbIdx),
    gaps: first.verbIdx.map((_, k) => [...new Set(variants.map((v) => v.toks[v.verbIdx[k]].word))]),
    explain: `${VERBS[t.verb].inf} · ${TENSES[tense]}. ${explain}`.trim(),
    // an elided « qu' » is glued to the next word, so it gets no gap of its own
    filler: f && !elided
      ? { fr: fillWord!, de: f.de, answers: [fillWord!, ...(f.kind === 'frame' ? [] : (f.or ?? []).map(bare))], cloze: gap([first.fillIdx]) }
      : undefined,
  }
}

/** Turns a random sentence into one exercise (tiles, translation or verb gap). */
export function sentenceExercise(opts: SentenceOpts = {}, kind?: 'build' | 'translate' | 'cloze'): Exercise {
  const s = randomSentence(opts)
  const k = kind ?? pick(['build', 'build', 'translate', 'cloze'] as const)
  if (k === 'cloze' && s.filler && Math.random() < 0.7) {
    return { type: 'cloze', text: s.filler.cloze, answers: [s.filler.answers], de: s.de, explain: s.explain }
  }
  if (k === 'cloze') {
    return { type: 'cloze', text: s.cloze, answers: s.gaps, de: s.de, hint: `${VERBS[s.verb].inf} · ${TENSES[s.tense]}`, explain: s.explain }
  }
  if (k === 'translate') return { type: 'translate', dir: 'de-fr', src: s.de, answers: [s.fr, ...s.alt], explain: s.explain }
  return { type: 'build', de: s.de, fr: s.fr, alt: s.alt, explain: s.explain }
}

export const SENTENCE_VERBS = [...new Set(T.map((t) => t.verb))]

/** Authored conversation sentence as gap exercise (the small word is missing) or word tiles. */
export function everydayExercise(e: Everyday, kind: 'build' | 'cloze' = pick(['build', 'cloze'])): Exercise {
  const [, before, word, after] = e.fr.match(/^(.*)\[(.+)\](.*)$/)!
  const explain = `${e.tip}.`
  if (kind === 'cloze') return { type: 'cloze', text: `${before}___${after}`, answers: [[word, ...(e.or ?? [])]], de: e.de, explain }
  return { type: 'build', de: e.de, fr: before + word + after, alt: [...(e.or ?? []).map((w) => before + w + after), ...(e.alt ?? [])], explain }
}

/** n different conversation sentences */
export const everydayExercises = (n: number) => shuffle(EVERYDAY).slice(0, n).map((e) => everydayExercise(e))

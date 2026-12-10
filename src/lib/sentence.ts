// Random sentence generator: subject + conjugated verb + complement, in présent / passé composé /
// futur proche, optionally negated – with a matching German translation.
import { expandForm, formsOf, TENSES, VERBS } from '../data/verbs'
import type { Exercise, TenseId } from '../data/types'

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
}

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]
const VOWEL = /^[aeéèêiîouyhâ]/i

/** Joins tokens with French elision (je → j', ne → n', de → d'). `word` = real word used for elision. */
function join(tokens: { show: string; word: string }[]) {
  let out = ''
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i], next = tokens[i + 1]
    if (next && ['je', 'ne', 'me', 'te', 'se'].includes(t.word.toLowerCase()) && VOWEL.test(next.word)) {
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

function frSentence(t: Template, s: Subject, neg: boolean, form: string, adjForm: string) {
  const words = form.split(' ')
  const comp = t.adj ? adjForm : neg && t.frNeg ? t.frNeg : t.fr
  const verbTok = words.map((w) => ({ show: w, word: w }))
  // ne … pas surrounds the conjugated (first) verb word, incl. the reflexive pronoun
  const toks = [{ show: s.fr, word: s.fr }]
  if (neg) toks.push({ show: 'ne', word: 'ne' }, verbTok[0], { show: 'pas', word: 'pas' }, ...verbTok.slice(1))
  else toks.push(...verbTok)
  toks.push({ show: comp, word: comp })
  return { text: cap(join(toks)) + '.', toks, verbIdx: toks.map((x, i) => (verbTok.includes(x) ? i : -1)).filter((i) => i >= 0) }
}

function deSentence(t: Template, s: Subject, tense: TenseId, neg: boolean) {
  const p = s.p
  const subj = s.de
  const comp = neg ? t.dcNeg : t.dc
  let body: string
  if (tense === 'present') body = `${t.de.pres[p]} ${comp}`
  else if (tense === 'futur') body = `${DE_AUX.werden[p]} ${comp} ${t.de.inf}`
  else body = `${DE_AUX[t.de.aux ?? 'haben'][p]} ${comp} ${t.de.part}`
  return cap(`${subj} ${body}`) + '.'
}

export interface SentenceOpts { verbs?: string[]; tenses?: TenseId[]; negation?: boolean }

export function availableTemplates(verbs?: string[]) {
  return T.filter((t) => VERBS[t.verb] && (!verbs || verbs.includes(t.verb)))
}

export function randomSentence(opts: SentenceOpts = {}): Sentence {
  let pool = availableTemplates(opts.verbs)
  if (!pool.length) pool = availableTemplates()
  const tenses = opts.tenses ?? ['present']
  const t = pick(pool)
  const ts = tenses.filter((x) => (t.tenses ?? ['present', 'passe', 'futur']).includes(x) && (x !== 'passe' || VERBS[t.verb].passe))
  const tense = ts.length ? pick(ts) : 'present'
  const s = pick(SUBJECTS)
  const neg = !!opts.negation && Math.random() < 0.35

  const raw = formsOf(t.verb, tense)[s.p]
  const main = agree(raw, s)
  // je / tu / nous / vous can be either gender – accept every agreement variant
  const ambiguous = !['il', 'elle', 'ils', 'elles', 'Marie', 'Paul', 'mes parents'].includes(s.fr)
  const forms = ambiguous ? [main, ...expandForm(raw).filter((f) => f !== main)] : [main]
  const adjFor = (fem: boolean) => adjective(t.fr, { ...s, fem })
  const variants = forms.flatMap((f) => (t.adj && ambiguous ? [adjFor(false), adjFor(true)] : [adjective(t.fr, s)]).map((a) => frSentence(t, s, neg, f, a)))
  const first = variants[0]
  const all = [...new Set(variants.map((v) => v.text))]

  const gapToks = first.toks.map((x, i) => (first.verbIdx.includes(i) ? { show: '___', word: x.word } : x))
  const explain = [
    neg && 'Verneinung: ne … pas umschließt das konjugierte Verb (vor Vokal n’).',
    neg && t.explainNeg,
    tense === 'passe' && (/\(e\)/.test(raw) ? 'Passé composé mit être – das Partizip richtet sich nach dem Subjekt.' : 'Passé composé = avoir + Partizip.'),
    tense === 'futur' && 'Futur proche = aller im Präsens + Infinitiv.',
    t.adj && 'Das Adjektiv richtet sich nach dem Subjekt: +e für feminin, +s für Plural.',
  ].filter(Boolean).join(' ')

  return {
    fr: first.text,
    alt: all.slice(1),
    de: deSentence(t, s, tense, neg),
    verb: t.verb,
    tense,
    neg,
    cloze: cap(join(gapToks)) + '.',
    gaps: first.verbIdx.map((_, k) => [...new Set(variants.map((v) => v.toks[v.verbIdx[k]].word))]),
    explain: `${VERBS[t.verb].inf} · ${TENSES[tense]}. ${explain}`.trim(),
  }
}

/** Turns a random sentence into one exercise (tiles, translation or verb gap). */
export function sentenceExercise(opts: SentenceOpts = {}, kind?: 'build' | 'translate' | 'cloze'): Exercise {
  const s = randomSentence(opts)
  const k = kind ?? pick(['build', 'build', 'translate', 'cloze'] as const)
  if (k === 'cloze') {
    return { type: 'cloze', text: s.cloze, answers: s.gaps, de: s.de, hint: `${VERBS[s.verb].inf} · ${TENSES[s.tense]}`, explain: s.explain }
  }
  if (k === 'translate') return { type: 'translate', dir: 'de-fr', src: s.de, answers: [s.fr, ...s.alt], explain: s.explain }
  return { type: 'build', de: s.de, fr: s.fr, alt: s.alt, explain: s.explain }
}

export const SENTENCE_VERBS = [...new Set(T.map((t) => t.verb))]

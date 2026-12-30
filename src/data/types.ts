export type DeckId = 'vocab' | 'phrase' | 'conj' | 'numbers' | 'mistakes'

export type LangId = 'fr' | 'es' | 'zh'

// In all these types `fr` stands for the language being learned, whichever course it is (stored progress
// and card kinds rely on the name). The YAML files use the real code: `es:`, `dir: de-es` …

/** A word or phrase pair. `alt` = further accepted answers in the learned language, `deAlt` = further accepted German answers. */
export interface Item {
  fr: string
  de: string
  alt?: string[]
  deAlt?: string[]
  note?: string
  /** pronunciation for scripts that need it (Chinese: pinyin with tone marks); also accepted as an answer */
  py?: string
}

export type TenseId = 'present' | 'passe' | 'futur'

export type Exercise =
  /** `py` (Chinese): the word tiles are pinyin words, the characters have no spaces */
  | { type: 'listen'; fr: string; de: string; py?: string; distract?: string[] }
  /** text uses ___ for each gap; answers[i] lists accepted words for gap i */
  | { type: 'cloze'; text: string; answers: string[][]; de: string; hint?: string; explain?: string }
  /** `fr-fr`: say a correct sentence the way people really speak */
  | { type: 'translate'; dir: 'fr-de' | 'de-fr' | 'fr-fr'; src: string; answers: string[]; explain?: string }
  /** build the French sentence for a German one from word tiles (or type it) */
  | { type: 'build'; de: string; fr: string; py?: string; alt?: string[]; distract?: string[]; explain?: string }
  | { type: 'choose'; prompt: string; options: string[]; answer: number; explain?: string; speak?: string }
  /** hear a number and type it as digits; `value` (also below) = the drawn number, set when the lesson is built */
  | { type: 'number'; min: number; max: number; value?: number }
  /** hear a price and type it */
  | { type: 'price'; max?: number; value?: number }
  /** hear a time and type it as hh:mm */
  | { type: 'time'; value?: number }
  /** put the forms of a verb next to the right persons (generated, not in the YAML files) */
  | { type: 'conj'; verb: string; tense: TenseId }

export type ExerciseKind = 'listen' | 'cloze' | 'translate' | 'numbers' | 'verbs' | 'satz'

/** A grammar rule shown in the lesson intro. */
export interface GrammarNote {
  title: string
  rule: string
  /** fun fact shown below the rule („Wusstest du?“) */
  trivia?: string
  /** optional table, e.g. endings or articles: [left, right] */
  table?: [string, string][]
  examples?: { fr: string; de: string; py?: string }[]
  /** questions about the rule in the lesson intro – only explained, never scored or turned into cards */
  quiz?: GrammarQuiz[]
}

export interface GrammarQuiz {
  q: string
  options: string[]
  /** position of the right option, counted from 0 */
  answer: number
  explain: string
}

export interface Lesson {
  /** stable id (progress is stored by it) – NOT the display position */
  id: number
  unit: string
  title: string
  topic: string
  /** 'vocab' = pure everyday-vocabulary lesson (exercises are generated); 'theory' = only explains, no words and no cards */
  kind?: 'vocab' | 'theory'
  /** first steps: everything is answered by tapping, nothing has to be typed */
  tap?: boolean
  vocab: Item[]
  phrases: Item[]
  verbs?: [string, TenseId][]
  /** known verbs the lesson needs again: shown in the overview, no cards */
  recap?: [string, TenseId][]
  grammar?: GrammarNote[]
  /** range for listening exercises */
  numbers?: [number, number]
  /** which numbers become cards; defaults to every number in `numbers` */
  numberCards?: number[]
  exercises: Exercise[]
}

export type CardKind = 'de-fr' | 'fr-de' | 'conj' | 'num-read' | 'num-listen'

export interface CardDef {
  id: string
  deck: DeckId
  kind: CardKind
  /** what is shown on the front */
  prompt: string
  /** accepted answers; first one is shown as solution */
  answers: string[]
  /** French text for speech output */
  speak?: string
  note?: string
  /** shown on the front as a tag, e.g. „être · Présent“ for a gap sentence from a verb drill */
  hint?: string
  /** the front is a correct sentence in the learned language, asked for in everyday language */
  casual?: boolean
  /** pronunciation shown with the learned-language text (Chinese: pinyin) */
  reading?: string
  lesson?: number
  /** for conjugation cards */
  conj?: { verb: string; meaning: string; tense: TenseId; person: number }
  /** user-created or collected from mistakes */
  custom?: boolean
}

export interface Verb {
  inf: string
  de: string
  present: string[]
  passe?: string[]
  /** futur proche is generated from aller + infinitive */
  note?: string
}

/** Conversation sentence; [brackets] mark the word that becomes the gap in cloze exercises. */
export interface Everyday {
  fr: string
  de: string
  /** what the bracketed word means / how it is used */
  tip: string
  /** other accepted words for the gap */
  or?: string[]
  /** other accepted complete sentences */
  alt?: string[]
}

export type Level = 'A1' | 'A2' | 'B1'

/** Piece of a reading text: a word with its translation, or spaces and punctuation (only `t`). */
export interface StoryPart {
  t: string
  de?: string
  /** pronunciation (Chinese) */
  py?: string
  /** the word is a form of this verb (key in verbs.yaml), used in this tense */
  verb?: { key: string; tense: TenseId }
}

/** Where an adapted story comes from; the licence asks for all of this to be shown. */
export interface StorySource {
  title: string
  by: string
  transl: string
  url: string
  license: 'CC BY 3.0' | 'CC BY 4.0'
}

/** Short text of the reading feed. */
export interface Story {
  title: string
  topic: string
  level: Level
  text: string
  source?: StorySource
  parts: StoryPart[]
}

/** Everything that comes from content/<lang>/*.yaml */
export interface CourseContent {
  lessons: Lesson[]
  verbs: Record<string, Verb>
  everyday: Everyday[]
  /** reading feed, in the order shown */
  texts: Story[]
  /** pronunciation of words that are in no lesson's word list (Chinese only, see lib/reading.ts) */
  readings: Record<string, string>
}

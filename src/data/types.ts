export type DeckId = 'vocab' | 'phrase' | 'conj' | 'numbers' | 'mistakes'

/** A word or phrase pair. `alt` = further accepted French answers, `deAlt` = further accepted German answers. */
export interface Item {
  fr: string
  de: string
  alt?: string[]
  deAlt?: string[]
  note?: string
}

export type TenseId = 'present' | 'passe' | 'futur'

export type Exercise =
  | { type: 'listen'; fr: string; de: string; distract?: string[] }
  /** text uses ___ for each gap; answers[i] lists accepted words for gap i */
  | { type: 'cloze'; text: string; answers: string[][]; de: string; hint?: string; explain?: string }
  | { type: 'translate'; dir: 'fr-de' | 'de-fr'; src: string; answers: string[]; explain?: string }
  /** build the French sentence for a German one from word tiles (or type it) */
  | { type: 'build'; de: string; fr: string; alt?: string[]; distract?: string[]; explain?: string }
  | { type: 'choose'; prompt: string; options: string[]; answer: number; explain?: string; speak?: string }
  /** hear a number and type it as digits */
  | { type: 'number'; min: number; max: number }
  /** hear a price and type it */
  | { type: 'price'; max?: number }
  /** hear a time and type it as hh:mm */
  | { type: 'time' }

export type ExerciseKind = 'listen' | 'cloze' | 'translate' | 'numbers' | 'verbs' | 'satz'

/** A grammar rule shown in the lesson intro. */
export interface GrammarNote {
  title: string
  rule: string
  /** fun fact shown below the rule („Wusstest du?“) */
  trivia?: string
  /** optional table, e.g. endings or articles: [left, right] */
  table?: [string, string][]
  examples?: { fr: string; de: string }[]
}

export interface Lesson {
  /** stable id (progress is stored by it) – NOT the display position */
  id: number
  unit: string
  title: string
  topic: string
  /** 'vocab' = pure everyday-vocabulary lesson (exercises are generated) */
  kind?: 'vocab'
  vocab: Item[]
  phrases: Item[]
  verbs?: [string, TenseId][]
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
  lesson?: number
  /** for conjugation cards */
  conj?: { verb: string; meaning: string; tense: TenseId; person: number }
  /** user-created or collected from mistakes */
  custom?: boolean
}

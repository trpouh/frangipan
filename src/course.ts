// The courses (French, Spanish, Chinese) and which one is active on this device.
// Content comes from content/<lang>/*.yaml; only what is really language logic lives here.
import { useSyncExternalStore } from 'react'
import frContent from 'virtual:content/fr'
import esContent from 'virtual:content/es'
import zhContent from 'virtual:content/zh'
import type { CourseContent, LangId, TenseId } from './data/types'
import { frenchNumber, frenchPrice, frenchTime, numberSolutions } from './lib/numbers'
import { spanishNumber, spanishPrice } from './lib/numbers.es'
import { chineseNumber, chinesePrice, chinesePriceChars, chineseSolutions, numeralPinyin } from './lib/numbers.zh'

export interface Course extends CourseContent {
  id: LangId
  /** short code for labels: DE → FR */
  code: string
  name: string
  /** the language's name for itself */
  ownName: string
  /** speech output */
  locale: string
  persons: string[]
  tenses: Partial<Record<TenseId, string>>
  /** drilled in „Verben“ before any verb lesson is finished */
  starterVerbs: [string, TenseId][]
  /** has the random-sentence generator (lib/sentence.ts, French only) */
  sentences: boolean
  /** the number as spoken (and shown) */
  number: (n: number) => string
  /** pronunciation shown under a number (Chinese: pinyin) */
  numberReading?: (n: number) => string
  numberSolutions: (n: number) => string[]
  price: (cents: number) => string
  priceSentence: (cents: number) => string
  /** only for courses with `time` exercises */
  time?: (h: number, m: number) => string
  timeSentence?: (h: number, m: number) => string
  /** the text of this language needs a reading next to it (Chinese: pinyin) */
  reading: boolean
  /** special characters offered below text inputs */
  accents: string[]
  clozeAccents: string[]
  /** noun with article – the card then asks for the article too */
  article: RegExp
  text: {
    morning: string; evening: string; go: string; tagline: string
    lessons: string; cards: string; progress: string
    praise: string[]; almost: string[]; solution: string
    /** after a lesson: ≥ 80 %, ≥ 50 %, below */
    lessonDone: [string, string, string]
    reviewDone: string; reviewEmpty: string; noMistakes: string
    voiceTest: string; voiceHello: string
    sampleCard: [string, string]
  }
}

export const COURSES: Record<LangId, Course> = {
  fr: {
    ...frContent,
    id: 'fr', code: 'FR', name: 'Französisch', ownName: 'Français', locale: 'fr-FR',
    persons: ['je', 'tu', 'il / elle', 'nous', 'vous', 'ils / elles'],
    tenses: { present: 'Présent', passe: 'Passé composé', futur: 'Futur proche' },
    starterVerbs: [['être', 'present'], ['avoir', 'present']],
    sentences: true, reading: false,
    number: frenchNumber, numberSolutions, price: frenchPrice, time: frenchTime,
    priceSentence: (c) => `Ça fait ${frenchPrice(c)}.`,
    timeSentence: (h, m) => `Il est ${frenchTime(h, m)}.`,
    accents: ['é', 'è', 'ê', 'à', 'ç', 'ù', 'î', 'ô', 'œ', '’'],
    clozeAccents: ['é', 'è', 'ê', 'à', 'ç', 'ô', 'î', 'û'],
    article: /^(le|la|les|un|une|des) |^l['’]/i,
    text: {
      morning: 'Bonjour,', evening: 'Bonsoir,', go: 'on y va ?', tagline: 'Bonjour, on y va ?',
      lessons: 'Leçons', cards: 'Cartes', progress: 'Progrès',
      praise: ['Parfait !', 'Très bien !', 'Super !', 'Bravo !', 'Exactement !'],
      almost: ['Presque !', 'Pas tout à fait…', 'Oups !'],
      solution: 'La solution',
      lessonDone: ['Magnifique !', 'Bien joué !', 'Courage !'],
      reviewDone: 'C’est fait !', reviewEmpty: 'Rien à faire.', noMistakes: 'très bien !',
      voiceTest: 'Bonjour, ça va ?', voiceHello: 'Bonjour, je suis votre voix.',
      sampleCard: ['la boulangerie', 'die Bäckerei'],
    },
  },
  es: {
    ...esContent,
    id: 'es', code: 'ES', name: 'Spanisch', ownName: 'Español', locale: 'es-ES',
    persons: ['yo', 'tú', 'él / ella', 'nosotros', 'vosotros', 'ellos / ellas'],
    tenses: { present: 'Presente' },
    starterVerbs: [['ser', 'present'], ['estar', 'present']],
    sentences: false, reading: false,
    number: spanishNumber, numberSolutions: (n) => [spanishNumber(n)], price: spanishPrice,
    priceSentence: (c) => `${c >= 100 && c < 200 ? 'Es' : 'Son'} ${spanishPrice(c)}.`,
    accents: ['á', 'é', 'í', 'ó', 'ú', 'ñ', 'ü', '¿', '¡'],
    clozeAccents: ['á', 'é', 'í', 'ó', 'ú', 'ñ', 'ü'],
    article: /^(el|la|los|las|un|una) /i,
    text: {
      morning: 'Buenos días,', evening: 'Buenas noches,', go: '¿empezamos?', tagline: 'Hola, ¿empezamos?',
      lessons: 'Lecciones', cards: 'Tarjetas', progress: 'Progreso',
      praise: ['¡Perfecto!', '¡Muy bien!', '¡Genial!', '¡Bravo!', '¡Exacto!'],
      almost: ['¡Casi!', 'No del todo…', '¡Uy!'],
      solution: 'La solución',
      lessonDone: ['¡Magnífico!', '¡Bien hecho!', '¡Ánimo!'],
      reviewDone: '¡Ya está!', reviewEmpty: 'Nada que hacer.', noMistakes: '¡muy bien!',
      voiceTest: 'Hola, ¿qué tal?', voiceHello: 'Hola, soy tu voz.',
      sampleCard: ['la panadería', 'die Bäckerei'],
    },
  },
  zh: {
    ...zhContent,
    id: 'zh', code: 'ZH', name: 'Chinesisch', ownName: '中文', locale: 'zh-CN',
    // no conjugation in Chinese: no persons, tenses or verb drills
    persons: [], tenses: {}, starterVerbs: [],
    sentences: false, reading: true,
    number: chineseNumber, numberReading: (n) => numeralPinyin(chineseNumber(n)), numberSolutions: chineseSolutions, price: chinesePrice,
    priceSentence: (c) => `一共${chinesePriceChars(c)}。`,
    // tone numbers: ni3 hao3 becomes nǐ hǎo
    accents: ['1', '2', '3', '4', 'ü'],
    clozeAccents: ['1', '2', '3', '4', 'ü'],
    article: /$^/,
    text: {
      morning: '早上好，', evening: '晚上好，', go: '我们开始吧！', tagline: '你好，我们开始吧！',
      lessons: '课程', cards: '卡片', progress: '进步',
      praise: ['太好了！', '很好！', '对了！', '真棒！', '完全正确！'],
      almost: ['差一点！', '不太对…', '哎呀！'],
      solution: '答案',
      lessonDone: ['太棒了！', '做得好！', '加油！'],
      reviewDone: '完成了！', reviewEmpty: '没有要复习的。', noMistakes: '很好！',
      voiceTest: '你好，你好吗？', voiceHello: '你好，我是你的声音。',
      sampleCard: ['面包店', 'die Bäckerei'],
    },
  },
}
export const LANGS = Object.keys(COURSES) as LangId[]

/** Card ids: French ones have no prefix (they existed first), all others start with „<lang>:“. */
export const cardPrefix = (lang: LangId) => (lang === 'fr' ? '' : `${lang}:`)
export const langOfCard = (id: string): LangId => LANGS.find((l) => l !== 'fr' && id.startsWith(`${l}:`)) ?? 'fr'
export const langOfLesson = (id: number): LangId => (id > 2000 ? 'zh' : id > 1000 ? 'es' : 'fr')

// ---------- active course (per device, not synced) ----------

const KEY = 'franigpan:lang'
function load(): LangId | null {
  try {
    const l = localStorage.getItem(KEY)
    return LANGS.find((x) => x === l) ?? null
  } catch {
    return null
  }
}
/** null = not chosen yet */
let lang: LangId | null = load()
const listeners = new Set<() => void>()

/** The active course. Screens may call it directly while rendering: App remounts them when it changes. */
export const course = (): Course => COURSES[lang ?? 'fr']

export function setLang(l: LangId) {
  lang = l
  try {
    localStorage.setItem(KEY, l)
  } catch {
    /* ignore */
  }
  listeners.forEach((f) => f())
}

export function onLangChange(f: () => void) {
  listeners.add(f)
  return () => {
    listeners.delete(f)
  }
}

export const useLang = () => useSyncExternalStore(onLangChange, () => lang)

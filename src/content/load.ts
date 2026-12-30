// Reads and checks the course files in content/<lang>/. Runs at build time only (vite.config.ts) and in
// tests – the app gets the finished data as `virtual:content/<lang>`. Any mistake stops the build and
// names the file.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'yaml'
import type { CourseContent, Everyday, Exercise, LangId, Lesson, Level, Story, StoryPart, TenseId, Verb } from '../data/types'
import { expandForm, futurProche } from '../data/forms.ts'

type Obj = Record<string, unknown>

/** Lesson ids of every language share one progress record, so each language gets its own range. */
const ID_OFFSET: Record<LangId, number> = { fr: 0, es: 1000, zh: 2000 }
const TENSES: Record<LangId, TenseId[]> = { fr: ['present', 'passe', 'futur'], es: ['present'], zh: [] }
const EXERCISES: Record<LangId, string[]> = {
  fr: ['listen', 'cloze', 'translate', 'build', 'choose', 'number', 'price', 'time'],
  es: ['listen', 'cloze', 'translate', 'build', 'choose', 'number', 'price'],
  zh: ['listen', 'cloze', 'translate', 'build', 'choose', 'number', 'price'],
}
/** Languages whose text needs a reading (`py`) next to it – it is also what the word tiles are made of. */
const READING: Partial<Record<LangId, boolean>> = { zh: true }
const LEVELS: Level[] = ['A1', 'A2', 'B1']
/** Only licences that allow adapting and any use, as long as the source is named */
const LICENSES = ['CC BY 3.0', 'CC BY 4.0']
/** The only exercises allowed in lessons without typing (`tap: true` or `kind: theory`). */
const TAP_EXERCISES = ['choose', 'listen', 'build']

class Checker {
  constructor(private lang: LangId, private file: string) {}
  fail(at: string, msg: string): never {
    throw new Error(`${this.file}: ${at ? `${at}: ` : ''}${msg}`)
  }
  obj(v: unknown, at: string, required: string[], optional: string[] = []): Obj {
    if (!v || typeof v !== 'object' || Array.isArray(v)) this.fail(at, 'expected an entry with fields')
    const o = v as Obj
    for (const k of required) if (o[k] === undefined || o[k] === null) this.fail(at, `"${k}" is missing`)
    for (const k of Object.keys(o)) if (!required.includes(k) && !optional.includes(k)) this.fail(at, `unknown field "${k}"`)
    return o
  }
  str(v: unknown, at: string): string {
    if (typeof v !== 'string' || !v.trim()) this.fail(at, `expected text, got ${JSON.stringify(v)} (put it in quotes?)`)
    return v
  }
  int(v: unknown, at: string): number {
    if (!Number.isInteger(v) || (v as number) < 0) this.fail(at, `expected a whole number, got ${JSON.stringify(v)}`)
    return v as number
  }
  list<T>(v: unknown, at: string, fn: (x: unknown, at: string) => T, min = 0): T[] {
    if (!Array.isArray(v)) this.fail(at, 'expected a list')
    if (v.length < min) this.fail(at, `needs at least ${min} ${min === 1 ? 'entry' : 'entries'}`)
    return v.map((x, i) => fn(x, `${at} ${i + 1}`))
  }
  strs = (v: unknown, at: string, min = 1) => this.list(v, at, (x, a) => this.str(x, a), min)
  texts(o: Obj, keys: string[], at: string) {
    for (const k of keys) if (o[k] !== undefined) this.str(o[k], `${at} ${k}`)
  }
  range(v: unknown, at: string): [number, number] {
    const r = this.list(v, at, (x, a) => this.int(x, a))
    if (r.length !== 2 || r[0] > r[1]) this.fail(at, 'expected [from, to]')
    return r as [number, number]
  }
  /** The files use the language code as field name; inside the app the learned language is always `fr`. */
  native(o: Obj): Obj {
    return Object.fromEntries(Object.entries(o).map(([k, v]) => [k === this.lang ? 'fr' : k, v]))
  }
  /** `py` is required for languages with a reading and not allowed otherwise */
  reading = (): string[] => (READING[this.lang] ? ['py'] : [])
  item(v: unknown, at: string) {
    const o = this.obj(v, at, [this.lang, 'de', ...this.reading()], ['alt', 'deAlt', 'note'])
    this.texts(o, [this.lang, 'de', 'note', 'py'], at)
    for (const k of ['alt', 'deAlt']) if (o[k] !== undefined) this.strs(o[k], `${at} ${k}`)
    return this.native(o)
  }
}

function checkExercise(c: Checker, lang: LangId, v: unknown, at: string): Exercise {
  const type = (v as Obj | null)?.type
  if (typeof type !== 'string' || !EXERCISES[lang].includes(type)) c.fail(at, `unknown type ${JSON.stringify(type)}, use ${EXERCISES[lang].join(', ')}`)
  const where = `${at} (${type})`
  switch (type) {
    case 'listen':
    case 'build': {
      const o = c.obj(v, where, ['type', lang, 'de', ...c.reading()], type === 'build' ? ['alt', 'distract', 'explain'] : ['distract'])
      c.texts(o, [lang, 'de', 'explain', 'py'], where)
      for (const k of ['alt', 'distract']) if (o[k] !== undefined) c.strs(o[k], `${where} ${k}`)
      return c.native(o) as Exercise
    }
    case 'cloze': {
      const o = c.obj(v, where, ['type', 'text', 'answers', 'de'], ['hint', 'explain'])
      c.texts(o, ['text', 'de', 'hint', 'explain'], where)
      const answers = c.list(o.answers, `${where} answers`, (x, a) => c.strs(x, a), 1)
      const gaps = (o.text as string).split('___').length - 1
      if (gaps !== answers.length) c.fail(where, `${gaps} gaps (___) but ${answers.length} answers`)
      return o as Exercise
    }
    case 'translate': {
      const o = c.obj(v, where, ['type', 'dir', 'src', 'answers'], ['explain'])
      c.texts(o, ['src', 'explain'], where)
      c.strs(o.answers, `${where} answers`)
      const dirs: Record<string, string> = { [`de-${lang}`]: 'de-fr', [`${lang}-de`]: 'fr-de', [`${lang}-${lang}`]: 'fr-fr' }
      const dir = dirs[o.dir as string]
      if (!dir) c.fail(where, `dir must be ${Object.keys(dirs).join(', ')}`)
      return { ...o, dir } as Exercise
    }
    case 'choose': {
      const o = c.obj(v, where, ['type', 'prompt', 'options', 'answer'], ['explain', 'speak'])
      c.texts(o, ['prompt', 'explain', 'speak'], where)
      const options = c.strs(o.options, `${where} options`, 2)
      if (c.int(o.answer, `${where} answer`) >= options.length) c.fail(where, 'answer is the position of the right option, counted from 0')
      return o as Exercise
    }
    case 'number': {
      const o = c.obj(v, where, ['type', 'min', 'max'])
      c.range([o.min, o.max], where)
      return o as Exercise
    }
    case 'price': {
      const o = c.obj(v, where, ['type'], ['max'])
      if (o.max !== undefined) c.int(o.max, `${where} max`)
      return o as Exercise
    }
    default:
      return c.obj(v, where, ['type']) as Exercise
  }
}

function checkLesson(c: Checker, lang: LangId, raw: unknown, verbs: Record<string, Verb>): Lesson {
  const o = c.obj(raw, '', ['id', 'unit', 'title', 'topic', 'vocab', 'phrases', 'exercises'], ['kind', 'tap', 'verbs', 'recap', 'grammar', 'numbers', 'numberCards'])
  c.texts(o, ['unit', 'title', 'topic'], '')
  const id = c.int(o.id, 'id')
  if (id < 1 || id >= 1000) c.fail('id', 'must be between 1 and 999')
  if (o.kind !== undefined && o.kind !== 'vocab' && o.kind !== 'theory') c.fail('kind', 'can only be "vocab" or "theory"')
  if (o.tap !== undefined && o.tap !== true) c.fail('tap', 'can only be true')
  if (o.numbers !== undefined) c.range(o.numbers, 'numbers')
  if (o.numberCards !== undefined) c.list(o.numberCards, 'numberCards', (x, a) => c.int(x, a))
  const out: Obj = { ...o, id: id + ID_OFFSET[lang] }
  out.vocab = c.list(o.vocab, 'vocab', (x, a) => c.item(x, a))
  out.phrases = c.list(o.phrases, 'phrases', (x, a) => c.item(x, a))
  out.exercises = c.list(o.exercises, 'exercises', (x, a) => checkExercise(c, lang, x, a))
  const exercises = out.exercises as Exercise[]
  if (o.tap || o.kind === 'theory') {
    const typed = exercises.findIndex((e) => !TAP_EXERCISES.includes(e.type))
    if (typed >= 0) c.fail(`exercises ${typed + 1}`, `needs typing, a lesson with tap or theory can only have ${TAP_EXERCISES.join(', ')}`)
  }
  if (o.kind === 'theory') {
    if ((o.vocab as unknown[]).length || (o.phrases as unknown[]).length) c.fail('kind', 'a theory lesson has no vocab and no phrases')
    if (!Array.isArray(o.grammar) || !o.grammar.length) c.fail('grammar', 'a theory lesson needs at least 1 entry')
    if (!exercises.length) c.fail('exercises', 'a theory lesson needs at least 1 entry')
  }
  for (const field of ['verbs', 'recap']) {
    if (o[field] === undefined) continue
    c.list(o[field], field, (x, a) => {
      const [verb, tense] = c.strs(x, a, 2)
      if (!verbs[verb]) c.fail(a, `"${verb}" is not in verbs.yaml`)
      if (!TENSES[lang].includes(tense as TenseId)) c.fail(a, `unknown tense "${tense}"`)
      if (tense === 'passe' && !verbs[verb].passe) c.fail(a, `"${verb}" has no passe in verbs.yaml`)
    })
  }
  if (o.grammar !== undefined) {
    out.grammar = c.list(o.grammar, 'grammar', (x, a) => {
      const g = c.obj(x, a, ['title', 'rule'], ['trivia', 'table', 'examples', 'quiz'])
      c.texts(g, ['title', 'rule', 'trivia'], a)
      if (g.table !== undefined) c.list(g.table, `${a} table`, (r, ra) => {
        if (c.strs(r, ra).length !== 2) c.fail(ra, 'needs exactly two columns')
      })
      if (g.quiz !== undefined) c.list(g.quiz, `${a} quiz`, (q, qa) => {
        const o = c.obj(q, qa, ['q', 'options', 'answer', 'explain'])
        c.texts(o, ['q', 'explain'], qa)
        const options = c.strs(o.options, `${qa} options`, 2)
        if (c.int(o.answer, `${qa} answer`) >= options.length) c.fail(qa, 'answer is the position of the right option, counted from 0')
      }, 1)
      if (g.examples === undefined) return g
      return { ...g, examples: c.list(g.examples, `${a} examples`, (e, ea) => {
        const ex = c.obj(e, ea, [lang, 'de', ...c.reading()])
        c.texts(ex, [lang, 'de', 'py'], ea)
        return c.native(ex)
      }) }
    })
  }
  return out as unknown as Lesson
}

/** A word with the apostrophe that belongs to it: « J'ai » is two words, « week-end » one */
const WORD = /[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*['’]?/gu
/** Chinese has no spaces: every character can start a word, the glossary decides how long it is */
const HAN_CHAR = /[\u3400-\u9fff]/g
const wordKey = (s: string) => s.toLowerCase().replace(/’/g, "'").replace(/\s+/g, ' ').trim()

type Gloss = Pick<StoryPart, 'de' | 'py'>
type VerbRef = NonNullable<StoryPart['verb']>

/** Every form in verbs.yaml → its verb. A participle alone („… et mangé“) counts as passé composé. */
function verbForms(verbs: Record<string, Verb>, lang: LangId): Map<string, VerbRef> {
  const forms = new Map<string, VerbRef>()
  const add = (form: string, key: string, tense: TenseId) => {
    const k = wordKey(form)
    if (!forms.has(k)) forms.set(k, { key, tense })
  }
  const all = Object.entries(verbs)
  for (const [key, v] of all) for (const f of [...v.present, v.inf]) add(f, key, 'present')
  for (const [key, v] of all) {
    for (const f of (v.passe ?? []).flatMap(expandForm)) {
      add(f, key, 'passe')
      add(f.split(' ').at(-1)!, key, 'passe')
    }
    if (lang === 'fr') for (const f of futurProche(v)) add(f, key, 'futur')
  }
  return forms
}

/** Cuts a text into tappable pieces. The longest entry wins, so « il y a » or « aujourd'hui » can be one piece. */
function cutText(text: string, words: Map<string, Gloss>, word: RegExp, verbOf: (key: string) => VerbRef | undefined): { parts: StoryPart[]; missing: string[]; used: Set<string> } {
  const found = [...text.matchAll(word)].map((m) => ({ from: m.index, to: m.index + m[0].length }))
  const parts: StoryPart[] = []
  const missing: string[] = []
  const used = new Set<string>()
  let pos = 0
  for (let i = 0; i < found.length;) {
    const { from } = found[i]
    let n = Math.min(8, found.length - i)
    while (n > 1 && !words.has(wordKey(text.slice(from, found[i + n - 1].to)))) n--
    const { to } = found[i + n - 1]
    const t = text.slice(from, to)
    const key = wordKey(t)
    const gloss = words.get(key)
    const verb = verbOf(key)
    if (from > pos) parts.push({ t: text.slice(pos, from) })
    parts.push({ t, ...gloss, ...(verb ? { verb } : {}) })
    if (gloss) used.add(key)
    else missing.push(t)
    pos = to
    i += n
  }
  if (pos < text.length) parts.push({ t: text.slice(pos) })
  return { parts, missing, used }
}

/** Everything in content/<lang>: verbs.yaml, lessons/*.yaml (file names give the order), optional everyday.yaml and texts.yaml */
export function loadContent(root: string, lang: LangId): CourseContent {
  const dir = join(root, lang)
  const read = (file: string): unknown => {
    try {
      return parse(readFileSync(join(dir, file), 'utf8'))
    } catch (e) {
      throw new Error(`${lang}/${file}: ${(e as Error).message}`)
    }
  }

  const vc = new Checker(lang, `${lang}/verbs.yaml`)
  // languages without conjugation (Chinese) have no verbs.yaml
  const verbs = (existsSync(join(dir, 'verbs.yaml')) ? read('verbs.yaml') ?? {} : {}) as Record<string, Verb>
  for (const [key, v] of Object.entries(verbs)) {
    const o = vc.obj(v, key, ['inf', 'de', 'present'], lang === 'fr' ? ['passe', 'note'] : ['note'])
    vc.texts(o, ['inf', 'de', 'note'], key)
    for (const t of ['present', 'passe']) {
      if (o[t] !== undefined && vc.strs(o[t], `${key} ${t}`).length !== 6) vc.fail(`${key} ${t}`, 'needs 6 forms')
    }
  }

  const seen = new Map<number, string>()
  const lessons = readdirSync(join(dir, 'lessons')).filter((f) => f.endsWith('.yaml')).sort().map((f) => {
    const file = `lessons/${f}`
    const c = new Checker(lang, `${lang}/${file}`)
    const l = checkLesson(c, lang, read(file), verbs)
    if (seen.has(l.id)) c.fail('id', `already used by ${seen.get(l.id)}`)
    seen.set(l.id, f)
    return l
  })
  if (!lessons.length) throw new Error(`${lang}/lessons: no lessons found`)

  let everyday: Everyday[] = []
  if (existsSync(join(dir, 'everyday.yaml'))) {
    const c = new Checker(lang, `${lang}/everyday.yaml`)
    everyday = c.list(read('everyday.yaml'), 'sentence', (x, a) => {
      const o = c.obj(x, a, [lang, 'de', 'tip'], ['or', 'alt'])
      c.texts(o, [lang, 'de', 'tip'], a)
      if (!/^[^[\]]*\[[^[\]]+\][^[\]]*$/.test(o[lang] as string)) c.fail(a, 'needs exactly one [word] in brackets')
      for (const k of ['or', 'alt']) if (o[k] !== undefined) c.strs(o[k], `${a} ${k}`)
      return c.native(o) as unknown as Everyday
    })
  }
  let texts: Story[] = []
  if (existsSync(join(dir, 'texts.yaml'))) {
    const c = new Checker(lang, `${lang}/texts.yaml`)
    const o = c.obj(read('texts.yaml'), '', ['glossary', 'texts'], ['verbs'])
    const map = (v: unknown, at: string): [string, unknown][] => {
      if (!v || typeof v !== 'object' || Array.isArray(v)) c.fail(at, 'expected a list of word: translation')
      return Object.entries(v as Obj).map(([w, x]) => [wordKey(w), x])
    }
    const glossary = (v: unknown, at: string) => map(v, at).map(([w, x]): [string, Gloss] => {
      if (!READING[lang]) return [w, { de: c.str(x, `${at} "${w}"`) }]
      const both = c.strs(x, `${at} "${w}"`)
      if (both.length !== 2) c.fail(`${at} "${w}"`, 'expected [pinyin, German]')
      return [w, { py: both[0], de: both[1] }]
    })
    const shared = glossary(o.glossary, 'glossary')
    const forms = verbForms(verbs, lang)
    // forms that are not in the tables, or (with false) look like a verb but are none
    const listed = new Set<string>()
    for (const [w, key] of o.verbs === undefined ? [] : map(o.verbs, 'verbs')) {
      listed.add(w)
      if (key === false) {
        forms.delete(w)
        continue
      }
      const [verb, tense = 'present'] = c.strs(Array.isArray(key) ? key : [key], `verbs "${w}"`)
      if (!verbs[verb]) c.fail(`verbs "${w}"`, `"${verb}" is not in verbs.yaml`)
      if (!TENSES[lang].includes(tense as TenseId)) c.fail(`verbs "${w}"`, `unknown tense "${tense}"`)
      forms.set(w, { key: verb, tense: tense as TenseId })
    }
    const seenWords = new Set<string>()
    texts = c.list(o.texts, 'text', (x, a) => {
      const s = c.obj(x, a, ['title', 'topic', 'level', 'text'], ['words', 'source'])
      c.texts(s, ['title', 'topic', 'text'], a)
      if (!LEVELS.includes(s.level as Level)) c.fail(`${a} level`, `must be one of ${LEVELS.join(', ')}`)
      if (s.source !== undefined) {
        const src = c.obj(s.source, `${a} source`, ['title', 'by', 'transl', 'url', 'license'])
        c.texts(src, ['title', 'by', 'transl', 'url'], `${a} source`)
        if (!LICENSES.includes(src.license as string)) c.fail(`${a} source license`, `must be one of ${LICENSES.join(', ')}`)
      }
      const own = s.words === undefined ? [] : glossary(s.words, `${a} words`)
      const text = (s.text as string).trim()
      const { parts, missing, used } = cutText(text, new Map([...shared, ...own]), READING[lang] ? HAN_CHAR : WORD, (k) => forms.get(k))
      if (missing.length) c.fail(a, `no translation for ${missing.map((w) => `"${w}"`).join(', ')}`)
      const unused = own.filter(([w]) => !used.has(w)).map(([w]) => `"${w}"`)
      if (unused.length) c.fail(`${a} words`, `${unused.join(', ')} not in the text`)
      used.forEach((w) => seenWords.add(w))
      const { title, topic, level, source } = s as unknown as Story
      return { title, topic, level, text, ...(source ? { source } : {}), parts }
    })
    const idle = [...listed].filter((w) => !seenWords.has(w)).map((w) => `"${w}"`)
    if (idle.length) c.fail('verbs', `${idle.join(', ')} not in any text`)
  }
  const readings: Record<string, string> = {}
  if (READING[lang] && existsSync(join(dir, 'readings.yaml'))) {
    const c = new Checker(lang, `${lang}/readings.yaml`)
    for (const [word, py] of Object.entries((read('readings.yaml') ?? {}) as Obj)) readings[word] = c.str(py, word)
  }
  return { lessons, verbs, everyday, texts, readings }
}

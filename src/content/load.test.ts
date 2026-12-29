import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { loadContent } from './load'

const VERBS = 'ser: { inf: ser, de: sein, present: [soy, eres, es, somos, sois, son] }\n'
const LESSON = `id: 1
unit: U
title: T
topic: X
verbs: [[ser, present]]
vocab: [{ es: hola, de: hallo }]
phrases: []
exercises:
  - { type: cloze, text: "___ Ana.", answers: [[Soy]], de: Ich bin Ana. }
  - { type: translate, dir: de-es, src: hallo, answers: [hola] }
`
function load(files: Record<string, string>) {
  const root = mkdtempSync(join(tmpdir(), 'content-'))
  mkdirSync(join(root, 'es/lessons'), { recursive: true })
  for (const [f, text] of Object.entries({ 'verbs.yaml': VERBS, ...files })) writeFileSync(join(root, 'es', f), text)
  return loadContent(root, 'es')
}
const lesson = (from: string, to: string) => () => {
  expect(LESSON).toContain(from)
  return load({ 'lessons/01-a.yaml': LESSON.replace(from, to) })
}

describe('loadContent', () => {
  it('maps the language code and gives Spanish lessons their own id range', () => {
    const [l] = load({ 'lessons/01-a.yaml': LESSON }).lessons
    expect(l.id).toBe(1001)
    expect(l.vocab[0]).toEqual({ fr: 'hola', de: 'hallo' })
    expect(l.exercises[1]).toMatchObject({ dir: 'de-fr' })
  })
  it('reads exercises that stay in the learned language', () => {
    const [l] = load({ 'lessons/01-a.yaml': LESSON.replace('dir: de-es', 'dir: es-es') }).lessons
    expect(l.exercises[1]).toMatchObject({ dir: 'fr-fr' })
  })
  describe('reading texts', () => {
    const texts = (glossary: string, words = '') => () => load({
      'lessons/01-a.yaml': LESSON,
      'texts.yaml': `glossary: ${glossary}\ntexts:\n  - { title: T, topic: X, level: A1, text: "Hola, por favor. L’ana hola!"${words} }\n`,
    }).texts[0].parts
    it('cuts a text into words with translation, the longest entry first', () => {
      const parts = texts(`{ hola: hallo, por: für, por favor: bitte, "l'": die, ana: Ana }`)()
      expect(parts.map((p) => p.t).join('')).toBe('Hola, por favor. L’ana hola!')
      expect(parts.filter((p) => p.de)).toEqual([
        { t: 'Hola', de: 'hallo' }, { t: 'por favor', de: 'bitte' }, { t: 'L’', de: 'die' }, { t: 'ana', de: 'Ana' }, { t: 'hola', de: 'hallo' },
      ])
    })
    it('names words without translation and leftover entries', () => {
      expect(texts(`{ hola: hallo, "l'": die }`)).toThrow('es/texts.yaml: text 1: no translation for "por", "favor", "ana"')
      expect(texts(`{ hola: hallo, por favor: bitte, "l'": die, ana: Ana }`, ', words: { adios: tschüss }')).toThrow('"adios" not in the text')
      expect(texts(`{ hola: hallo, por favor: bitte, "l'": die, ana: Ana }`, ', words: { ana: Anna }')()).toContainEqual({ t: 'ana', de: 'Anna' })
    })
    it('marks verb forms, listed ones too, and checks level and source', () => {
      const text = (more: string, head = '') => () => load({
        'lessons/01-a.yaml': LESSON,
        'texts.yaml': `${head}glossary: { soy: bin, era: war, ana: Ana }\ntexts:\n  - { title: T, topic: X, text: "Soy Ana. Era Ana.", ${more} }\n`,
      }).texts[0]
      const verbs = 'verbs: { era: ser }\n'
      expect(text('level: A1', verbs)().parts.filter((p) => p.verb)).toEqual([
        { t: 'Soy', de: 'bin', verb: { key: 'ser', tense: 'present' } }, { t: 'Era', de: 'war', verb: { key: 'ser', tense: 'present' } },
      ])
      expect(text('level: A1', 'verbs: { soy: false }\n')().parts.some((p) => p.verb)).toBe(false)
      expect(text('level: A1', 'verbs: { era: ir }\n')).toThrow('"ir" is not in verbs.yaml')
      expect(text('level: A1', 'verbs: { fue: ser }\n')).toThrow('"fue" not in any text')
      expect(text('level: C3')).toThrow('must be one of A1, A2, B1')
      expect(text('level: A1, source: { title: T, by: X, transl: Y, url: Z, license: CC BY-NC 3.0 }')).toThrow('source license')
    })
  })
  it('orders lessons by file name', () => {
    const r = load({ 'lessons/02-b.yaml': LESSON, 'lessons/01-a.yaml': LESSON.replace('id: 1', 'id: 7') })
    expect(r.lessons.map((l) => l.id)).toEqual([1007, 1001])
  })
  it('names file and place of a mistake', () => {
    expect(lesson('{ es: hola, de: hallo }', '{ es: hola }')).toThrow('es/lessons/01-a.yaml: vocab 1: "de" is missing')
    expect(lesson('de: hallo }', 'de: hallo, nots: x }')).toThrow('unknown field "nots"')
    expect(lesson('de: hallo }', 'de: 5 }')).toThrow('expected text, got 5')
    expect(lesson('[[Soy]]', '[[Soy], [x]]')).toThrow('1 gaps (___) but 2 answers')
    expect(lesson('type: cloze', 'type: clozze')).toThrow('unknown type "clozze"')
    expect(lesson('dir: de-es', 'dir: de-fr')).toThrow('dir must be')
    expect(lesson('[[ser, present]]', '[[ir, present]]')).toThrow('"ir" is not in verbs.yaml')
    expect(lesson('topic: X', 'topic: [')).toThrow('es/lessons/01-a.yaml')
    expect(() => load({ 'lessons/01-a.yaml': LESSON, 'lessons/02-b.yaml': LESSON })).toThrow('already used by 01-a.yaml')
  })
  it('reads grammar questions and checks the answer position', () => {
    const quiz = `grammar:\n  - title: G\n    rule: R\n    quiz:\n      - { q: Wo?, options: [a, b], answer: 1, explain: Weil. }\nunit: U`
    expect(load({ 'lessons/01-a.yaml': LESSON.replace('unit: U', quiz) }).lessons[0].grammar![0].quiz![0].answer).toBe(1)
    expect(lesson('unit: U', quiz.replace('answer: 1', 'answer: 2'))).toThrow('grammar 1 quiz 1: answer is the position')
    expect(lesson('unit: U', quiz.replace(', explain: Weil.', ''))).toThrow('"explain" is missing')
  })
  it('needs pinyin for Chinese and does not need a verbs file', () => {
    const root = mkdtempSync(join(tmpdir(), 'content-'))
    mkdirSync(join(root, 'zh/lessons'), { recursive: true })
    const zh = 'id: 1\nunit: U\ntitle: T\ntopic: X\nvocab: [{ zh: 你好, de: hallo, py: nǐ hǎo }]\nphrases: []\nexercises: []\n'
    writeFileSync(join(root, 'zh/lessons/01-a.yaml'), zh)
    expect(loadContent(root, 'zh').lessons[0]).toMatchObject({ id: 2001, vocab: [{ fr: '你好', py: 'nǐ hǎo' }] })
    writeFileSync(join(root, 'zh/lessons/01-a.yaml'), zh.replace(', py: nǐ hǎo', ''))
    expect(() => loadContent(root, 'zh')).toThrow('"py" is missing')
  })
  it('allows no typing in tap and theory lessons', () => {
    const root = mkdtempSync(join(tmpdir(), 'content-'))
    mkdirSync(join(root, 'zh/lessons'), { recursive: true })
    const file = join(root, 'zh/lessons/01-a.yaml')
    const head = 'id: 1\nunit: U\ntitle: T\ntopic: X\nvocab: []\nphrases: []\n'
    writeFileSync(file, `${head}tap: true\nexercises: [{ type: cloze, text: 我___, answers: [[叫]], de: x }]\n`)
    expect(() => loadContent(root, 'zh')).toThrow('needs typing')
    writeFileSync(file, `${head}kind: theory\nexercises: []\n`)
    expect(() => loadContent(root, 'zh')).toThrow('grammar')
  })
})

describe('course files', () => {
  for (const lang of ['fr', 'es', 'zh'] as const) {
    it(`content/${lang} is valid`, () => {
      expect(loadContent(resolve(import.meta.dirname, '../../content'), lang).lessons.length).toBeGreaterThan(0)
    })
  }
})

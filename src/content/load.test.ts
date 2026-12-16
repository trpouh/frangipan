import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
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
})

import { afterEach, describe, expect, it } from 'vitest'
import { COURSES, setLang } from '../course'
import { builtinCards } from '../data/cards'
import type { Lesson } from '../data/types'
import { buildRound } from '../screens/Practice'
import { completeLesson, getState, isUnlocked, resetAll } from '../store'
import ids from './fixtures/zh-card-ids.json'
import { readingOf, readingParts } from './reading'

const { zh, fr } = COURSES
afterEach(() => {
  resetAll()
  setLang('fr')
})
const HAN = /[\u3400-\u9fff]/

/** every text of a lesson that is shown with pinyin above it */
function texts(l: Lesson): string[] {
  const notes = (l.grammar ?? []).flatMap((g) => [g.title, g.rule, g.trivia, ...(g.table ?? []).flat(), ...(g.examples ?? []).map((e) => e.de),
    ...(g.quiz ?? []).flatMap((q) => [q.q, q.explain, ...q.options])])
  const ex = l.exercises.flatMap((e) => {
    const explain = 'explain' in e ? e.explain : undefined
    if (e.type === 'choose') return [e.prompt, explain, ...e.options]
    if (e.type === 'cloze') return [e.text, explain, e.answers.reduce((t, a) => t.replace('___', a[0]), e.text)]
    if (e.type === 'translate') return [e.src, explain, e.answers[0]]
    return [explain]
  })
  return [l.title, ...notes, ...ex, ...[...l.vocab, ...l.phrases].map((i) => i.note)].filter((t): t is string => !!t)
}

describe('pinyin above Chinese text', () => {
  it('splits mixed text into words', () => {
    expect(readingParts('Was antwortest du auf 谢谢？', zh)).toEqual([{ t: 'Was antwortest du auf ' }, { t: '谢谢', py: 'xièxie' }, { t: '？' }])
    expect(readingOf('我十八岁', zh)).toBe('wǒ shí bā suì')
  })
  it('does not repeat pinyin that is already in the text', () => {
    expect(readingParts('zwei: 两 liǎng', zh).some((p) => p.py)).toBe(false)
  })
  it('leaves other languages alone', () => expect(readingParts('Bonjour 你好', fr)).toEqual([{ t: 'Bonjour 你好' }]))
  it('knows every word that is shown (missing ones go to content/zh/readings.yaml)', () => {
    const missing = new Set<string>()
    for (const l of zh.lessons) for (const t of texts(l)) {
      const parts = readingParts(t, zh)
      // runs whose pinyin is written next to them stay whole on purpose
      parts.forEach((p, i) => {
        const near = `${parts[i - 1]?.t ?? ''}${parts[i + 1]?.t ?? ''}`
        if (HAN.test(p.t) && !p.py && !/[āáǎàēéěèīíǐìōóǒòūúǔùǚ]/.test(near)) missing.add(`${p.t} ← ${t}`)
      })
    }
    expect([...missing]).toEqual([])
  })
  it('agrees with the pinyin written in the lessons', () => {
    const flat = (s: string) => s.toLowerCase().replace(/[\s'’.,!?。，！？]/g, '')
    for (const l of zh.lessons) {
      for (const it of [...l.phrases, ...l.exercises, ...(l.grammar ?? []).flatMap((g) => g.examples ?? [])]) {
        if ('py' in it && it.py && 'fr' in it) expect(flat(readingOf(it.fr, zh) ?? `? ${it.fr}`), it.fr).toBe(flat(it.py))
      }
    }
  })
})

describe('Chinese for beginners', () => {
  it('keeps every card and lesson that existed before lesson 1 was split', () => {
    const cards = builtinCards(zh)
    expect(ids.cards.filter((id) => !cards.has(id))).toEqual([])
    const lessons = new Set(zh.lessons.map((l) => l.id))
    expect(ids.lessons.filter((id) => !lessons.has(id))).toEqual([])
  })
  it('does not lock the next lesson for someone who did the old lessons', () => {
    setLang('zh')
    ids.lessons.slice(0, -1).forEach((id, i) => {
      completeLesson(id, 80)
      expect(isUnlocked(getState(), ids.lessons[i + 1])).toBe(true)
    })
  })
  it('asks for no typing in the first five lessons and brings few new words', () => {
    for (const l of zh.lessons.slice(0, 5)) {
      expect(l.kind === 'theory' || l.tap, l.title).toBe(true)
      expect(l.vocab.length, l.title).toBeLessThanOrEqual(4)
    }
  })
  it('has something to practise even when only the theory lesson is done', () => {
    setLang('zh')
    completeLesson(zh.lessons[0].id, 100)
    for (const kind of ['listen', 'translate', 'cloze', 'numbers'] as const) expect(buildRound(kind).length, kind).toBeGreaterThan(0)
  })
})

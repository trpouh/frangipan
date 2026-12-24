// Pinyin above Chinese text: splits a text into words and looks up how each one is read.
import { course, type Course } from '../course'
import { numeralPinyin } from './numbers.zh'

const HAN = /([\u3400-\u9fff]+)/

export interface ReadingPart {
  t: string
  /** pronunciation, only on parts in Chinese characters */
  py?: string
}

const DICTS = new WeakMap<Course, { words: Map<string, string>; longest: number }>()
function dictOf(c: Course) {
  let d = DICTS.get(c)
  if (!d) {
    const words = new Map<string, string>()
    for (const l of c.lessons) for (const it of l.vocab) if (it.py) words.set(it.fr, it.py)
    for (const [w, py] of Object.entries(c.readings)) words.set(w, py)
    d = { words, longest: Math.max(1, ...[...words.keys()].map((w) => w.length)) }
    DICTS.set(c, d)
  }
  return d
}

const plain = (s: string) => s.toLowerCase().replace(/[\s'’(（·,:]/g, '')

/** Splits mixed text („Was antwortest du auf 谢谢？“) into parts; words that are not known have no `py`. */
export function readingParts(text: string, c: Course = course()): ReadingPart[] {
  if (!c.reading || !HAN.test(text)) return [{ t: text }]
  const { words, longest } = dictOf(c)
  const chunks = text.split(HAN)
  return chunks.flatMap((chunk, n): ReadingPart[] => {
    if (n % 2 === 0) return chunk ? [{ t: chunk }] : []
    const out: ReadingPart[] = []
    for (let i = 0; i < chunk.length; ) {
      let len = Math.min(longest, chunk.length - i)
      while (len > 1 && !words.has(chunk.slice(i, i + len))) len--
      const t = chunk.slice(i, i + len)
      const numeral = numeralPinyin(t)
      const py = words.get(t) ?? (numeral !== t ? numeral : undefined)
      out.push(py ? { t, py } : { t })
      i += len
    }
    // „两 liǎng“, „mā 妈“: the text already says how it is read
    const said = plain(out.map((p) => p.py ?? '').join(''))
    if (said && (plain(chunks[n + 1]).startsWith(said) || plain(chunks[n - 1]).endsWith(said))) return [{ t: chunk }]
    return out
  })
}

/** Pinyin of a whole text, undefined if a word is not known. */
export function readingOf(text: string, c: Course = course()): string | undefined {
  const parts = readingParts(text, c)
  if (!c.reading || !HAN.test(text) || parts.some((p) => HAN.test(p.t) && !p.py)) return undefined
  return parts.map((p) => p.py ?? p.t).join(' ')
}

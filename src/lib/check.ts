// Answer normalisation, comparison and character diff.

export type Verdict = 'correct' | 'accent' | 'typo' | 'wrong'

const APOS = /[’‘`´]/g

export function normalize(s: string, keepAccents = true) {
  let t = s.toLowerCase().replace(APOS, "'").replace(/[«»"“”„.,!?;:¿¡()…–—-]/g, ' ')
  t = t.replace(/\s+/g, ' ').replace(/\s*'\s*/g, "'").trim()
  if (!keepAccents) t = stripAccents(t)
  return t
}

export function stripAccents(s: string) {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/œ/g, 'oe').replace(/æ/g, 'ae')
}

export function levenshtein(a: string, b: string) {
  const m = a.length, n = b.length
  if (!m) return n
  if (!n) return m
  let prev = Array.from({ length: n + 1 }, (_, i) => i)
  for (let i = 1; i <= m; i++) {
    const cur = [i]
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    }
    prev = cur
  }
  return prev[n]
}

/** Compare an answer to all accepted solutions and return best verdict + matched solution. */
export function check(input: string, solutions: string[]): { verdict: Verdict; best: string } {
  const inp = normalize(input)
  if (!inp) return { verdict: 'wrong', best: solutions[0] }
  let best = solutions[0]
  let bestDist = Infinity
  for (const sol of solutions) {
    const s = normalize(sol)
    if (inp === s) return { verdict: 'correct', best: sol }
    if (normalize(input, false) === normalize(sol, false)) return { verdict: 'accent', best: sol }
    const d = levenshtein(inp, s)
    if (d < bestDist) {
      bestDist = d
      best = sol
    }
  }
  const len = normalize(best).length
  // tolerate a single typo for longer answers (not for short words like "un"/"une")
  if (len >= 8 && bestDist === 1) return { verdict: 'typo', best }
  return { verdict: 'wrong', best }
}

export type DiffPart = { t: string; k: 'same' | 'del' | 'ins' }

/** Character-level diff (LCS) between typed text and solution. */
export function diff(typed: string, solution: string): DiffPart[] {
  const a = [...typed], b = [...solution]
  const m = a.length, n = b.length
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0))
  for (let i = m - 1; i >= 0; i--)
    for (let j = n - 1; j >= 0; j--)
      dp[i][j] = eqLoose(a[i], b[j]) ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1])
  const out: DiffPart[] = []
  const push = (t: string, k: DiffPart['k']) => {
    const last = out[out.length - 1]
    if (last && last.k === k) last.t += t
    else out.push({ t, k })
  }
  let i = 0, j = 0
  while (i < m && j < n) {
    if (eqLoose(a[i], b[j])) {
      push(b[j], a[i] === b[j] || a[i].toLowerCase() === b[j].toLowerCase() ? 'same' : 'ins')
      i++; j++
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      push(a[i++], 'del')
    } else {
      push(b[j++], 'ins')
    }
  }
  while (i < m) push(a[i++], 'del')
  while (j < n) push(b[j++], 'ins')
  return out
}

/**
 * Marks only what was wrong in the typed text – nothing is inserted, the solution is shown separately.
 * Sentences are compared word by word, single words letter by letter.
 */
export function markTyped(typed: string, solution: string): { t: string; bad: boolean }[] {
  const words = typed.trim().split(/\s+/)
  const sentence = words.length > 1 || solution.trim().includes(' ')
  const a = sentence ? words : [...typed.trim()]
  const b = sentence ? solution.trim().split(/\s+/) : [...solution.trim()]
  const key = (x: string) => (sentence ? normalize(x, false) : stripAccents(x.toLowerCase().replace(APOS, "'")))
  const ka = a.map(key), kb = b.map(key)
  const dp = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0))
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      dp[i][j] = ka[i] === kb[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1])
  // a completely different word: strike it as a whole instead of keeping a few chance letters
  if (!sentence && dp[0][0] < a.length / 2) return [{ t: typed.trim(), bad: true }]
  const out: { t: string; bad: boolean }[] = []
  const push = (t: string, bad: boolean) => {
    const last = out[out.length - 1]
    const sep = sentence && last ? ' ' : ''
    if (last && last.bad === bad) last.t += sep + t
    else {
      if (last && sep) last.t += sep
      out.push({ t, bad })
    }
  }
  let i = 0, j = 0
  while (i < a.length) {
    if (j < b.length && ka[i] === kb[j]) { push(a[i++], false); j++ }
    else if (j < b.length && dp[i][j + 1] > dp[i + 1][j]) j++
    else push(a[i++], true)
  }
  return out
}

function eqLoose(x: string, y: string) {
  const nx = x.toLowerCase().replace(APOS, "'"), ny = y.toLowerCase().replace(APOS, "'")
  return nx === ny || stripAccents(nx) === stripAccents(ny)
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Split a French sentence into word tiles, keeping punctuation attached. */
export function tokenize(s: string) {
  const out: string[] = []
  for (const t of s.split(/\s+/).filter(Boolean)) {
    // French puts a space before ? ! : ; » – keep that punctuation on the previous word
    if (/^[?!:;»]+$/.test(t) && out.length) out[out.length - 1] += `\u00a0${t}`
    else if (out.length && out[out.length - 1] === '«') out[out.length - 1] += `\u00a0${t}`
    else out.push(t)
  }
  return out
}

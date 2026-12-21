// Chinese numerals (characters + pinyin).

const DIGITS = '零一二三四五六七八九'
const PY: Record<string, string> = {
  零: 'líng', 一: 'yī', 二: 'èr', 两: 'liǎng', 三: 'sān', 四: 'sì', 五: 'wǔ', 六: 'liù', 七: 'qī', 八: 'bā', 九: 'jiǔ',
  十: 'shí', 百: 'bǎi', 千: 'qiān', 万: 'wàn', 点: 'diǎn',
}

/** 0–9999. `inner`: part of a bigger number, so 10–19 keep their 一 (一百一十) */
function section(n: number, inner: boolean): string {
  const d = [Math.floor(n / 1000), Math.floor(n / 100) % 10, Math.floor(n / 10) % 10, n % 10]
  const units = ['千', '百', '十', '']
  let out = ''
  let zero = false
  d.forEach((x, i) => {
    if (x === 0) {
      if (out) zero = true
      return
    }
    if (zero) out += '零'
    zero = false
    // 两千 but 二百 / 二十 / 二
    const digit = x === 2 && i === 0 ? '两' : DIGITS[x]
    out += i === 2 && x === 1 && !out && !inner ? '十' : digit + units[i]
  })
  return out
}

/** Characters, e.g. 21 → 二十一, 105 → 一百零五, 20 000 → 两万 */
export function chineseNumber(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > 99_999_999) throw new Error(`unsupported number ${n}`)
  if (n === 0) return '零'
  if (n < 10000) return section(n, false)
  const hi = Math.floor(n / 10000), lo = n % 10000
  const head = (hi === 2 ? '两' : section(hi, false)) + '万'
  if (!lo) return head
  return head + (lo < 1000 ? '零' : '') + section(lo, true)
}

/** Pinyin of a numeral in characters, syllables separated by spaces: 二十一 → èr shí yī */
export const numeralPinyin = (s: string) => [...s].map((c) => PY[c] ?? c).join(' ')

/** Accepted answers: characters, pinyin with and without spaces, and 二 for a leading 两 */
export function chineseSolutions(n: number): string[] {
  const hz = chineseNumber(n)
  const out = [hz, numeralPinyin(hz)]
  if (hz.includes('两')) out.push(hz.replace('两', '二'))
  return out
}

/** Prices the way they are spoken, with 块 (as taught in the café lesson): 3,50 → 三块五, 3,25 → 三块两毛五, 3,05 → 三块零五分 */
export function chinesePriceChars(cents: number) {
  const e = Math.floor(cents / 100), jiao = Math.floor(cents / 10) % 10, fen = cents % 10
  const num = (n: number) => (n === 2 ? '两' : chineseNumber(n))
  let out = `${num(e)}块`
  if (jiao && fen) out += `${num(jiao)}毛${chineseNumber(fen)}`
  else if (jiao) out += chineseNumber(jiao)
  else if (fen) out += `零${chineseNumber(fen)}分`
  return out
}

const PY_PRICE: Record<string, string> = { 块: 'kuài', 毛: 'máo', 分: 'fēn' }
export function chinesePrice(cents: number) {
  const hz = chinesePriceChars(cents)
  return `${hz} · ${[...hz].map((c) => PY_PRICE[c] ?? numeralPinyin(c)).join(' ')}`
}

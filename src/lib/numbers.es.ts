// Spanish number words.

const SMALL = ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez',
  'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte',
  'veintiuno', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve']
const TENS = ['', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa']
const HUNDREDS = ['', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos']

/** uno → un, veintiuno → veintiún in front of a noun (and mil) */
const beforeNoun = (w: string) => w.replace(/veintiuno$/, 'veintiún').replace(/uno$/, 'un')

export function spanishNumber(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > 999_999) throw new Error(`unsupported number ${n}`)
  if (n < 30) return SMALL[n]
  if (n < 100) return n % 10 ? `${TENS[Math.floor(n / 10)]} y ${SMALL[n % 10]}` : TENS[n / 10]
  if (n === 100) return 'cien'
  if (n < 1000) return HUNDREDS[Math.floor(n / 100)] + (n % 100 ? ` ${spanishNumber(n % 100)}` : '')
  const k = Math.floor(n / 1000), r = n % 1000
  return (k === 1 ? 'mil' : `${beforeNoun(spanishNumber(k))} mil`) + (r ? ` ${spanishNumber(r)}` : '')
}

export function spanishPrice(cents: number) {
  const e = Math.floor(cents / 100), c = cents % 100
  const euros = `${beforeNoun(spanishNumber(e))} euro${e === 1 ? '' : 's'}`
  return c ? `${euros} con ${spanishNumber(c)}` : euros
}

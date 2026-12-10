// French number words (1990 spelling reform: hyphens everywhere is also accepted by the checker).

const UNITS = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix',
  'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf']
const TENS = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante']

function below100(n: number): string {
  if (n < 20) return UNITS[n]
  if (n < 70) {
    const t = Math.floor(n / 10), u = n % 10
    if (u === 0) return TENS[t]
    if (u === 1) return `${TENS[t]} et un`
    return `${TENS[t]}-${UNITS[u]}`
  }
  if (n < 80) {
    if (n === 71) return 'soixante et onze'
    return `soixante-${UNITS[n - 60]}`
  }
  if (n === 80) return 'quatre-vingts'
  return `quatre-vingt-${UNITS[n - 80]}`
}

function below1000(n: number): string {
  if (n < 100) return below100(n)
  const h = Math.floor(n / 100), r = n % 100
  const head = h === 1 ? 'cent' : `${UNITS[h]} cent${r === 0 ? 's' : ''}`
  return r === 0 ? head : `${head} ${below100(r)}`
}

function below1e6(n: number): string {
  if (n < 1000) return below1000(n)
  const k = Math.floor(n / 1000), r = n % 1000
  // mille is invariable, and cent / vingt lose their s in front of it
  const head = k === 1 ? 'mille' : `${below1000(k).replace(/s$/, '')} mille`
  return r === 0 ? head : `${head} ${below1000(r)}`
}

export function frenchNumber(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > 999_999_999) throw new Error(`unsupported number ${n}`)
  if (n < 1_000_000) return below1e6(n)
  const m = Math.floor(n / 1_000_000), r = n % 1_000_000
  // million is a noun: un million, deux millions (and « quatre-vingts millions » keeps its s)
  const head = `${below1000(m)} million${m > 1 ? 's' : ''}`
  return r === 0 ? head : `${head} ${below1e6(r)}`
}

/** 1500 → "1 500" (French thousands separator, plain space) */
export const formatNumber = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')

/** Accepted spellings: traditional + all-hyphen (rectifications de 1990). */
export function numberSolutions(n: number): string[] {
  const t = frenchNumber(n)
  const h = t.replace(/ /g, '-')
  return t === h ? [t] : [t, h]
}

export function formatPrice(cents: number) {
  const e = Math.floor(cents / 100), c = cents % 100
  return c ? `${formatNumber(e)},${String(c).padStart(2, '0')} €` : `${formatNumber(e)} €`
}

export function frenchPrice(cents: number) {
  const e = Math.floor(cents / 100), c = cents % 100
  const euros = `${frenchNumber(e)} euro${e > 1 ? 's' : ''}`
  return c ? `${euros} ${frenchNumber(c)}` : euros
}

export function frenchTime(h: number, m: number) {
  const hours = h === 0 ? 'minuit' : h === 12 ? 'midi' : `${frenchNumber(h)} heure${h > 1 ? 's' : ''}`
  if (m === 0) return hours
  return `${hours} ${frenchNumber(m)}`
}

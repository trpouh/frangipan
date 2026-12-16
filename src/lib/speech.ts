// Text-to-speech via the Web Speech API, preferring a working voice of the active course's language.
//
// Some installed voices are silent (e.g. macOS "Daniel (Französisch (Frankreich))" when its
// data is not downloaded): they fire `end` almost immediately without producing audio.
// We detect that, mark the voice as broken and retry with the next candidate.
// Not on iOS: there every speak() outside a tap fails ("not-allowed"), the retries happen outside
// the tap too, and so every French voice used to end up blacklisted — leaving the app mute.

const GOOD = /^(thomas|marie|amélie|audrey|aurélie|google français|microsoft (denise|henri|julie|paul|eloise|remy|vivienne)|mónica|marisol|jorge|google español$|microsoft (elvira|alvaro|helena|laura))/i
const NOVELTY = /^(eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|bubbles|jester|superstar|bad news|good news|bells|boing|cellos|organ|trinoids|whisper|wobble|zarvox)\b/i
// v2: the old list may have blacklisted all voices on iPhones (see above), so start over
const BROKEN_KEY = 'franigpan:broken-voices-v2'
try {
  localStorage.removeItem('franigpan:broken-voices')
} catch {
  /* ignore */
}

const IS_IOS =
  typeof navigator !== 'undefined' &&
  (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1))

const broken = new Set<string>(
  (() => {
    try {
      return JSON.parse(localStorage.getItem(BROKEN_KEY) ?? '[]') as string[]
    } catch {
      return []
    }
  })(),
)

let preferred: string | null = null
let locale = 'fr-FR'

export const canSpeak = () => typeof speechSynthesis !== 'undefined'

function rank(v: SpeechSynthesisVoice) {
  let r = 0
  if (v.lang.replace('_', '-') === locale) r += 4
  if (GOOD.test(v.name)) r += 10
  if (NOVELTY.test(v.name)) r -= 10
  if (/\(.*\)/.test(v.name)) r -= 3
  if (/premium|enhanced|natural|neural/i.test(v.name)) r += 3
  if (v.localService) r += 1
  return r
}

/** Voices of the active language, best first (broken ones excluded). */
export function courseVoices(includeBroken = false): SpeechSynthesisVoice[] {
  if (!canSpeak()) return []
  return speechSynthesis
    .getVoices()
    .filter((v) => v.lang.toLowerCase().startsWith(locale.slice(0, 2)))
    .filter((v) => includeBroken || !broken.has(v.name))
    .sort((a, b) => rank(b) - rank(a))
}

export function setSpeech(loc: string, name: string | null) {
  locale = loc
  preferred = name
  if (name) {
    broken.delete(name)
    saveBroken()
  }
}

function saveBroken() {
  try {
    localStorage.setItem(BROKEN_KEY, JSON.stringify([...broken]))
  } catch {
    /* ignore */
  }
}

function candidates(): SpeechSynthesisVoice[] {
  const list = courseVoices()
  if (preferred) {
    const p = list.find((v) => v.name === preferred)
    if (p) return [p, ...list.filter((v) => v !== p)]
  }
  return list
}

// keep a reference: Chrome can garbage-collect utterances mid-speech and drop the audio
let current: SpeechSynthesisUtterance | null = null
let token = 0

export function speak(text: string, opts: { slow?: boolean; rate?: number; onEnd?: () => void } = {}) {
  if (!canSpeak()) return opts.onEnd?.()
  const my = ++token
  // iOS Safari drops an utterance queued right after a needless cancel()/resume(),
  // so only call them when there is actually something to stop / unpause.
  if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel()
  if (speechSynthesis.paused) speechSynthesis.resume() // Chrome sometimes stays "paused" after a cancel
  const voices = candidates()
  attempt(text, voices, 0, opts, my)
}

function attempt(
  text: string,
  voices: SpeechSynthesisVoice[],
  idx: number,
  opts: { slow?: boolean; rate?: number; onEnd?: () => void },
  my: number,
) {
  const u = new SpeechSynthesisUtterance(text)
  const voice = voices[idx]
  u.lang = voice?.lang ?? locale
  if (voice) u.voice = voice
  const base = opts.rate ?? 0.95
  u.rate = opts.slow ? base * 0.7 : base
  let started = 0
  u.onstart = () => {
    started = performance.now()
  }
  const finish = (failed: boolean) => {
    if (my !== token) return // superseded by a newer speak() call
    const elapsed = started ? performance.now() - started : 0
    // a real utterance of ≥ 4 letters takes well over 300 ms; faster = silent/broken voice
    const silent = failed || (text.replace(/\W/g, '').length >= 4 && elapsed < 300)
    if (silent && voice && !IS_IOS && idx + 1 < voices.length) {
      broken.add(voice.name)
      saveBroken()
      if (preferred === voice.name) preferred = null
      attempt(text, voices, idx + 1, opts, my)
      return
    }
    current = null
    opts.onEnd?.()
  }
  u.onend = () => finish(false)
  u.onerror = (e) => {
    // 'not-allowed' = blocked because not triggered by a tap; says nothing about the voice
    if (e.error === 'interrupted' || e.error === 'canceled' || e.error === 'not-allowed') {
      if (my === token) opts.onEnd?.()
      return
    }
    finish(true)
  }
  current = u
  speechSynthesis.speak(u)
}

/** current utterance, exposed for debugging */
export const _current = () => current

if (canSpeak()) {
  // voices load asynchronously in Chrome; touching the list triggers loading
  speechSynthesis.getVoices()
  speechSynthesis.addEventListener?.('voiceschanged', () => speechSynthesis.getVoices())
}

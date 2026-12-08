// Text-to-speech via the Web Speech API, preferring a French voice.

let voice: SpeechSynthesisVoice | null = null

function pickVoice() {
  if (typeof speechSynthesis === 'undefined') return
  const voices = speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith('fr'))
  const rank = (v: SpeechSynthesisVoice) =>
    (v.lang === 'fr-FR' ? 4 : 0) + (/premium|enhanced|natural|google/i.test(v.name) ? 2 : 0) + (v.localService ? 1 : 0)
  voice = voices.sort((a, b) => rank(b) - rank(a))[0] ?? null
}

if (typeof speechSynthesis !== 'undefined') {
  pickVoice()
  speechSynthesis.addEventListener?.('voiceschanged', pickVoice)
}

export const canSpeak = () => typeof speechSynthesis !== 'undefined'

export function speak(text: string, opts: { slow?: boolean; rate?: number; onEnd?: () => void } = {}) {
  if (!canSpeak()) return opts.onEnd?.()
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'fr-FR'
  if (voice) u.voice = voice
  const base = opts.rate ?? 0.95
  u.rate = opts.slow ? base * 0.7 : base
  u.onend = () => opts.onEnd?.()
  u.onerror = () => opts.onEnd?.()
  speechSynthesis.speak(u)
}

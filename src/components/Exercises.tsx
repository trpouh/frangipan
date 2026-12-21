import { useEffect, useMemo, useState } from 'react'
import type { Exercise, LangId } from '../data/types'
import { course } from '../course'
import { check, shuffle, tokenize, type Verdict } from '../lib/check'
import { formatNumber, formatPrice } from '../lib/numbers'
import { countAnswer, resetCombo } from '../lib/combo'
import { speak } from '../lib/speech'
import { addMistake, getState, logExercise } from '../store'
import { Eye, Keyboard, Play, Tiles } from './Icons'
import { FeedbackSheet, Marked, SpeakButton, TypeInput, TypedResult, almost, praise } from './ui'

type Done = (ok: boolean) => void

export function ExerciseView({ ex, onDone: done }: { ex: Exercise; onDone: Done }) {
  const onDone = (ok: boolean) => {
    countAnswer(ok)
    done(ok)
  }
  switch (ex.type) {
    case 'listen': return <Listen ex={ex} onDone={onDone} />
    case 'build': return <Listen ex={{ type: 'listen', fr: ex.fr, de: ex.de, py: ex.py, distract: ex.distract }} build={ex} onDone={onDone} />
    case 'cloze': return <Cloze ex={ex} onDone={onDone} />
    case 'translate': return <Translate ex={ex} onDone={onDone} />
    case 'choose': return <Choose ex={ex} onDone={onDone} />
    case 'number':
    case 'price':
    case 'time': return <NumberEx ex={ex} onDone={onDone} />
  }
}

function Heading({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div className="eyebrow blue">{eyebrow}</div>
      <h2 className="title">{title}</h2>
    </div>
  )
}

function Player({ text, autoPlay = true }: { text: string; autoPlay?: boolean }) {
  const [playing, setPlaying] = useState(false)
  const [slow, setSlow] = useState(getState().settings.slowAudio)
  const play = (s = slow) => {
    setPlaying(true)
    speak(text, { slow: s, onEnd: () => setPlaying(false) })
  }
  useEffect(() => {
    if (!autoPlay) return
    const t = setTimeout(() => play(), 300)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text])
  const bars = useMemo(() => Array.from({ length: 18 }, (_, i) => 8 + Math.abs(Math.sin(i * 1.7 + text.length)) * 30), [text])
  return (
    <div className="player">
      <button className="play" aria-label="Abspielen" onClick={() => play()}><Play /></button>
      <div className={`wave ${playing ? 'on' : ''}`}>
        {bars.map((h, i) => <i key={i} style={{ height: h }} />)}
      </div>
      <button className={`speed ${slow ? 'on' : ''}`} aria-label="Langsam" onClick={() => { setSlow(!slow); play(!slow) }}>
        0,7×
      </button>
    </div>
  )
}

function Footer({ disabled, onCheck, onReveal, children }: { disabled?: boolean; onCheck: () => void; onReveal: () => void; children?: React.ReactNode }) {
  return (
    <div className="bottom" style={{ paddingTop: 24 }}>
      {children}
      <div style={{ display: 'flex', gap: 10 }}>
        <button className="btn soft reveal" aria-label="Lösung zeigen" title="Lösung zeigen" onClick={onReveal}><Eye /></button>
        <button className="btn primary" style={{ flex: 1 }} disabled={disabled} onClick={onCheck}>Prüfen</button>
      </div>
    </div>
  )
}

/** Remembers that the solution was shown: the try is logged once and no longer counts as solved. */
function usePeek() {
  const [peeked, setPeeked] = useState(false)
  return {
    peeked,
    log: () => { if (!peeked) logExercise() },
    peek: () => {
      resetCombo()
      if (!peeked) logExercise()
      setPeeked(true)
    },
  }
}

function MistakeButton({ onSave }: { onSave: () => void }) {
  const [saved, setSaved] = useState(false)
  return (
    <button className="btn ghost-white" style={{ flex: 1 }} disabled={saved} onClick={() => { onSave(); setSaved(true) }}>
      {saved ? 'Gemerkt' : 'Als Karte merken'}
    </button>
  )
}

// ---------------- Listen ----------------

/** Listening dictation – or, with `build`, assembling the sentence for a German one. */
function Listen({ ex, onDone, build }: { ex: Extract<Exercise, { type: 'listen' }>; onDone: Done; build?: Extract<Exercise, { type: 'build' }> }) {
  // Chinese is written without spaces: the tiles are the pinyin words
  const words = useMemo(() => tokenize(ex.py ?? ex.fr), [ex.py, ex.fr])
  const solutions = [ex.fr, ...(ex.py ? [ex.py] : []), ...(build?.alt ?? [])]
  const bank = useMemo(() => {
    const extra = [...(ex.distract ?? [])]
    if (extra.length < 3) extra.push(...autoDistract(words, 3 - extra.length + (words.length < 3 ? 1 : 0)))
    return shuffle([...words, ...extra].map((w, i) => ({ w, i })))
  }, [words, ex.distract])
  const [picked, setPicked] = useState<number[]>([])
  const [typing, setTyping] = useState(false)
  const p = usePeek()
  const [typed, setTyped] = useState('')
  const [result, setResult] = useState<{ verdict: Verdict; input: string; revealed?: boolean } | null>(null)

  const answer = typing ? typed : picked.map((i) => bank.find((b) => b.i === i)!.w).join(' ')
  const submit = () => {
    if (!answer.trim()) return
    p.log()
    const r = check(answer, solutions)
    setResult({ verdict: r.verdict, input: answer })
    if (r.verdict === 'wrong') saveMistake()
  }
  const saveMistake = () => {
    const reading = ex.py ? { reading: ex.py } : {}
    if (build) addMistake({ kind: 'de-fr', prompt: build.de, answers: solutions, note: build.explain, speak: build.fr, ...reading })
    else addMistake({ kind: 'fr-de', prompt: ex.fr, answers: [ex.de], speak: ex.fr, ...reading })
  }
  const reveal = () => {
    p.peek()
    setResult({ verdict: 'wrong', input: '', revealed: true })
    if (!p.peeked) saveMistake()
  }
  const ok = result && result.verdict !== 'wrong'

  return (
    <>
      <div className="ex">
        {build ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div className="eyebrow blue">Satz bauen · DE → {course().code}</div>
            <h2 className="title" style={{ fontSize: 26, lineHeight: '32px' }}>{build.de}</h2>
          </div>
        ) : (
          <>
            <Heading eyebrow="Hören" title="Was hast du gehört?" />
            <Player text={ex.fr} />
          </>
        )}
        {result?.revealed ? null : result ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <TypedResult typed={result.input} solution={check(result.input, solutions).best} verdict={result.verdict} />
          </div>
        ) : typing ? (
          <TypeInput value={typed} onChange={setTyped} onSubmit={submit} placeholder={`Auf ${course().name} tippen …`} />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
            <div className="answer-line">
              {picked.map((i) => (
                <button key={i} className="word" onClick={() => setPicked(picked.filter((p) => p !== i))}>
                  {bank.find((b) => b.i === i)!.w}
                </button>
              ))}
            </div>
            <div className="bank">
              {bank.map((b) => (
                <button key={b.i} className={`word ${picked.includes(b.i) ? 'used' : ''}`} onClick={() => setPicked([...picked, b.i])}>
                  {b.w}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      {result ? (
        <FeedbackSheet ok={!!ok} revealed={result.revealed} onHide={() => setResult(null)} title={ok ? praise() : almost()} onNext={() => onDone(!!ok && !p.peeked)}
          extra={build ? <SpeakButtonLight text={build.fr} /> : undefined}>
          <div>
            <div className="sol serif" style={{ fontWeight: 700, fontSize: 19 }}>{ex.fr}</div>
            {ex.py && <div className="reading" style={{ marginTop: 2 }}>{ex.py}</div>}
            <p style={{ marginTop: 4 }}>{ex.de}</p>
            {build?.explain && <p style={{ marginTop: 4 }}>{build.explain}</p>}
          </div>
        </FeedbackSheet>
      ) : (
        <Footer disabled={!answer.trim()} onCheck={submit} onReveal={reveal}>
          <button className="link-btn" onClick={() => setTyping(!typing)}>
            {typing ? <><Tiles /> Lieber Wortkacheln</> : <><Keyboard /> Lieber selbst tippen</>}
          </button>
        </Footer>
      )}
    </>
  )
}

const WORD_POOL: Partial<Record<LangId, string[]>> = {}
function autoDistract(words: string[], n: number) {
  const c = course()
  const pool = (WORD_POOL[c.id] ??= [...new Set(c.lessons.flatMap((l) => l.phrases.flatMap((p) => tokenize(p.py ?? p.fr))))])
  const have = new Set(words.map((w) => w.toLowerCase()))
  return shuffle(pool.filter((w) => !have.has(w.toLowerCase()))).slice(0, n)
}

/** Pinyin for a Chinese text that also occurs as a word, phrase or example with a reading. */
const READINGS: Partial<Record<LangId, Map<string, string>>> = {}
function readingOf(text: string): string | undefined {
  const c = course()
  if (!c.reading) return undefined
  let m = READINGS[c.id]
  if (!m) {
    m = READINGS[c.id] = new Map()
    const key = (s: string) => s.replace(/[\s。，？！.,?!]/g, '')
    for (const l of c.lessons) {
      for (const it of [...l.vocab, ...l.phrases, ...l.exercises, ...(l.grammar ?? []).flatMap((g) => g.examples ?? [])])
        if ('fr' in it && 'py' in it && it.py) m.set(key(it.fr), it.py)
    }
  }
  return m.get(text.replace(/[\s。，？！.,?!]/g, ''))
}

// ---------------- Cloze ----------------

function Cloze({ ex, onDone }: { ex: Extract<Exercise, { type: 'cloze' }>; onDone: Done }) {
  const parts = ex.text.split('___')
  const [vals, setVals] = useState<string[]>(ex.answers.map(() => ''))
  const [res, setRes] = useState<Verdict[] | null>(null)
  const p = usePeek()
  const [revealed, setRevealed] = useState(false)
  const submit = () => {
    if (vals.some((v) => !v.trim())) return
    p.log()
    const r = vals.map((v, i) => check(v, ex.answers[i]).verdict)
    setRes(r)
    if (r.some((x) => x === 'wrong')) saveMistake()
  }
  const saveMistake = () =>
    addMistake({ kind: 'de-fr', prompt: ex.text, answers: [ex.answers.map((a) => a[0]).join(' … ')], hint: ex.hint, note: ex.de, speak: fill(ex) })
  const reveal = () => {
    p.peek()
    setRevealed(true)
    setRes(ex.answers.map(() => 'wrong'))
    if (!p.peeked) saveMistake()
  }
  const ok = res && res.every((x) => x !== 'wrong')
  const solution = fill(ex)
  return (
    <>
      <div className="ex">
        <Heading eyebrow="Vervollständigen" title="Welches Wort fehlt?" />
        <div className="cloze">
          {parts.map((part, i) => (
            <span key={i}>
              {part}
              {i < parts.length - 1 &&
                (res ? (
                  <span className={res[i] === 'wrong' && !revealed ? 'bad' : 'ok'}>{res[i] === 'wrong' ? ex.answers[i][0] : vals[i]}</span>
                ) : (
                  <input
                    autoFocus={i === 0}
                    value={vals[i]}
                    size={Math.max(4, ex.answers[i][0].length + 1)}
                    autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false}
                    onChange={(e) => setVals(vals.map((v, j) => (j === i ? e.target.value : v)))}
                    onKeyDown={(e) => e.key === 'Enter' && submit()}
                  />
                ))}
            </span>
          ))}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {ex.hint && <span className="tag"><b>{ex.hint}</b></span>}
          <span className="muted" style={{ fontSize: 14 }}>{ex.de}</span>
        </div>
        {!res && (
          <div className="accents">
            {course().clozeAccents.map((a) => (
              <button key={a} onMouseDown={(e) => e.preventDefault()} onClick={() => {
                const el = document.activeElement as HTMLInputElement | null
                const idx = el?.tagName === 'INPUT' ? [...document.querySelectorAll('.cloze input')].indexOf(el) : 0
                setVals(vals.map((v, j) => (j === Math.max(0, idx) ? v + a : v)))
              }}>{a}</button>
            ))}
          </div>
        )}
      </div>
      {res ? (
        <FeedbackSheet ok={!!ok} revealed={revealed} onHide={() => { setRevealed(false); setRes(null) }} title={ok ? praise() : almost()} onNext={() => onDone(!!ok && !p.peeked)}
          extra={<SpeakButtonLight text={solution} />}>
          {res.some((r) => r === 'accent') && <p><b>Achte auf die {course().reading ? 'Töne' : 'Akzente'}:</b> {ex.answers.map((a) => a[0]).join(', ')}</p>}
          {ex.explain && <p>{ex.explain}</p>}
          {!ok && !ex.explain && <p className="sol">{solution}</p>}
        </FeedbackSheet>
      ) : (
        <Footer disabled={vals.some((v) => !v.trim())} onCheck={submit} onReveal={reveal} />
      )}
    </>
  )
}

const fill = (ex: Extract<Exercise, { type: 'cloze' }>) => {
  const parts = ex.text.split('___')
  return parts.map((p, i) => p + (i < ex.answers.length ? ex.answers[i][0] : '')).join('')
}

function SpeakButtonLight({ text }: { text: string }) {
  return <SpeakButton text={text} size={54} />
}

// ---------------- Translate ----------------

function Translate({ ex, onDone }: { ex: Extract<Exercise, { type: 'translate' }>; onDone: Done }) {
  const [val, setVal] = useState('')
  const p = usePeek()
  const [res, setRes] = useState<{ verdict: Verdict; best: string; revealed?: boolean } | null>(null)
  const toFr = ex.dir === 'de-fr'
  const submit = () => {
    if (!val.trim()) return
    p.log()
    const r = check(val, ex.answers)
    setRes(r)
  }
  const reveal = () => {
    p.peek()
    setRes({ verdict: 'wrong', best: ex.answers[0], revealed: true })
  }
  const ok = res && res.verdict !== 'wrong'
  const saveMistake = () =>
    addMistake({ kind: ex.dir, prompt: ex.src, answers: ex.answers, note: ex.explain, speak: toFr ? ex.answers[0] : ex.src })
  return (
    <>
      <div className="ex" style={{ gap: 24 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div className="eyebrow blue">Übersetzen · {toFr ? `DE → ${course().code}` : `${course().code} → DE`}</div>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
            <h2 className="title" style={{ fontSize: 28, lineHeight: '34px', flex: 1 }}>{ex.src}</h2>
            {!toFr && <SpeakButton text={ex.src} auto />}
          </div>
          {!toFr && readingOf(ex.src) && <div className="reading" style={{ marginTop: 0 }}>{readingOf(ex.src)}</div>}
        </div>
        {res?.revealed ? null : res?.verdict === 'wrong' ? (
          <div className="textbox">
            <div className="small faint" style={{ fontWeight: 600 }}>Deine Übersetzung</div>
            <div className="yours"><Marked typed={val} solution={res.best} /></div>
          </div>
        ) : res ? (
          <TypedResult typed={val} solution={res.best} verdict={res.verdict} />
        ) : (
          <div className="textbox">
            <div className="small faint" style={{ fontWeight: 600 }}>{toFr ? `Auf ${course().name}` : 'Auf Deutsch'}</div>
            <textarea
              autoFocus value={val} lang={toFr ? course().id : 'de'}
              autoCapitalize="sentences" autoCorrect="off" spellCheck={false}
              placeholder="Übersetzung tippen …"
              onChange={(e) => setVal(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  submit()
                }
              }}
            />
          </div>
        )}
        {!res && toFr && (
          <div className="accents">
            {course().accents.map((a) => (
              <button key={a} onMouseDown={(e) => e.preventDefault()} onClick={() => setVal(val + a)}>{a}</button>
            ))}
          </div>
        )}
      </div>
      {res ? (
        <FeedbackSheet ok={!!ok} revealed={res.revealed} onHide={() => setRes(null)} title={ok ? praise() : almost()} onNext={() => onDone(!!ok && !p.peeked)}
          extra={!ok ? <MistakeButton onSave={saveMistake} /> : undefined}>
          {res.verdict !== 'correct' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div className="eyebrow" style={{ color: 'inherit' }}>{ok ? 'Genau so' : 'Richtig'}</div>
              <div className="sol">{res.best}</div>
              {toFr && readingOf(res.best) && <div className="reading" style={{ marginTop: 0 }}>{readingOf(res.best)}</div>}
            </div>
          )}
          {res.verdict === 'accent' && <p>Fast perfekt – nur die {course().reading ? 'Töne' : 'Akzente'} fehlen.</p>}
          {ex.explain && <p>{ex.explain}</p>}
        </FeedbackSheet>
      ) : (
        <Footer disabled={!val.trim()} onCheck={submit} onReveal={reveal} />
      )}
    </>
  )
}

// ---------------- Choose ----------------

function Choose({ ex, onDone }: { ex: Extract<Exercise, { type: 'choose' }>; onDone: Done }) {
  const [sel, setSel] = useState<number | null>(null)
  const p = usePeek()
  const [revealed, setRevealed] = useState(false)
  const order = useMemo(() => shuffle(ex.options.map((_, i) => i)), [ex])
  const ok = sel === ex.answer && !revealed
  const reveal = () => {
    p.peek()
    setRevealed(true)
    setSel(ex.answer)
  }
  useEffect(() => {
    if (ex.speak) {
      const t = setTimeout(() => speak(ex.speak!), 300)
      return () => clearTimeout(t)
    }
  }, [ex.speak])
  const pick = (i: number) => {
    if (sel !== null) return
    p.log()
    setSel(i)
    if (i !== ex.answer && /[a-zà-ÿ]/i.test(ex.options[ex.answer])) speak(ex.options[ex.answer])
  }
  return (
    <>
      <div className="ex">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div className="eyebrow blue">Auswählen</div>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
            <h2 className="title" style={{ flex: 1 }}>{ex.prompt}</h2>
            {ex.speak && <SpeakButton text={ex.speak} />}
          </div>
        </div>
        <div className="choices">
          {order.map((i) => (
            <button key={i} className={`choice ${sel !== null && i === ex.answer ? 'ok' : ''} ${sel === i && i !== ex.answer ? 'bad' : ''}`} onClick={() => pick(i)}>
              {ex.options[i]}
            </button>
          ))}
        </div>
      </div>
      {sel === null ? (
        <div className="bottom" style={{ paddingTop: 24 }}>
          <button className="btn soft" onClick={reveal}><Eye /> Lösung zeigen</button>
        </div>
      ) : (
        <FeedbackSheet ok={ok} revealed={revealed} onHide={() => { setRevealed(false); setSel(null) }} title={ok ? praise() : almost()} onNext={() => onDone(ok && !p.peeked)}>
          {!ok && <p className="sol">Richtig: <b>{ex.options[ex.answer]}</b></p>}
          {ex.explain && <p>{ex.explain}</p>}
        </FeedbackSheet>
      )}
    </>
  )
}

// ---------------- Numbers, prices, times ----------------

const PRICE_CENTS = [0, 0, 10, 20, 25, 40, 50, 50, 60, 75, 80, 90, 95, 99]
const MINUTES = [0, 0, 5, 10, 15, 20, 25, 30, 30, 40, 45, 50]
const rnd = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1))

function NumberEx({ ex, onDone }: { ex: Extract<Exercise, { type: 'number' | 'price' | 'time' }>; onDone: Done }) {
  const task = useMemo(() => {
    const co = course()
    if (ex.type === 'number') {
      const n = rnd(ex.min, ex.max)
      return { say: co.number(n), words: co.number(n), expect: String(n), shown: formatNumber(n), eyebrow: 'Zahlen hören', title: 'Welche Zahl hörst du?', ph: ex.max >= 1000 ? 'z. B. 1 500' : 'z. B. 17' }
    }
    if (ex.type === 'price') {
      const c = rnd(1, ex.max ?? 30) * 100 + PRICE_CENTS[rnd(0, PRICE_CENTS.length - 1)]
      return { say: co.priceSentence(c), words: co.price(c), expect: String(c), shown: formatPrice(c), eyebrow: 'Preise hören', title: 'Wie viel kostet es?', ph: 'z. B. 7,50' }
    }
    const h = rnd(1, 23), m = MINUTES[rnd(0, MINUTES.length - 1)]
    return { say: co.timeSentence!(h, m), words: co.time!(h, m), expect: `${h}:${String(m).padStart(2, '0')}`, shown: `${h}:${String(m).padStart(2, '0')}`, eyebrow: 'Uhrzeit hören', title: 'Wie spät ist es?', ph: 'z. B. 8:15' }
  }, [ex])
  const [val, setVal] = useState('')
  const [ok, setOk] = useState<boolean | null>(null)
  const p = usePeek()
  const [revealed, setRevealed] = useState(false)
  const submit = () => {
    if (!val.trim()) return
    p.log()
    const good = parseAnswer(ex.type, val) === task.expect
    setOk(good)
    if (!good) saveMistake()
  }
  const saveMistake = () => {
    if (ex.type === 'number') addMistake({ kind: 'num-listen', prompt: '', answers: [task.expect], speak: task.say })
  }
  const reveal = () => {
    p.peek()
    setRevealed(true)
    setOk(false)
    if (!p.peeked) saveMistake()
  }
  return (
    <>
      <div className="ex">
        <Heading eyebrow={task.eyebrow} title={task.title} />
        <Player text={task.say} />
        {ok === null ? (
          <TypeInput value={val} onChange={setVal} onSubmit={submit} numeric placeholder={task.ph} />
        ) : revealed ? null : (
          <div className={`typed ${ok ? 'ok' : 'bad'}`}>
            <span>{val}</span>
            <span className="lbl">{ok ? 'Richtig' : `Richtig: ${task.shown}`}</span>
          </div>
        )}
      </div>
      {ok !== null ? (
        <FeedbackSheet ok={ok} revealed={revealed} onHide={() => { setRevealed(false); setOk(null) }} title={ok ? praise() : almost()} onNext={() => onDone(ok && !p.peeked)}>
          <p className="sol"><b>{task.shown}</b> = {task.words}</p>
        </FeedbackSheet>
      ) : (
        <Footer disabled={!val.trim()} onCheck={submit} onReveal={reveal} />
      )}
    </>
  )
}

function parseAnswer(type: 'number' | 'price' | 'time', v: string) {
  const s = v.trim().replace(/€|euros?|uhr|h$/gi, '').trim()
  if (type === 'number') return String(parseInt(s.replace(/\D/g, ''), 10))
  if (type === 'price') {
    const m = s.replace(/\s/g, '').match(/^(\d+)(?:[.,](\d{1,2}))?$/)
    if (!m) return ''
    return String(parseInt(m[1], 10) * 100 + (m[2] ? parseInt(m[2].padEnd(2, '0'), 10) : 0))
  }
  const m = s.match(/^(\d{1,2})(?:[:.h ](\d{1,2}))?$/)
  if (!m) return ''
  return `${parseInt(m[1], 10)}:${String(m[2] ? parseInt(m[2], 10) : 0).padStart(2, '0')}`
}


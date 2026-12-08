import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { LESSONS } from '../data/lessons'
import type { Exercise, ExerciseKind } from '../data/types'
import { shuffle } from '../lib/check'
import { getState } from '../store'
import { ExerciseView } from '../components/Exercises'
import { SessionHeader } from '../components/ui'
import { Check } from '../components/Icons'

const TITLES: Record<ExerciseKind, string> = { listen: 'Hören', cloze: 'Lücken', translate: 'Übersetzen', numbers: 'Zahlen & Zeit' }
const ROUND = 8

function buildRound(kind: ExerciseKind): Exercise[] {
  const s = getState()
  const done = LESSONS.filter((l) => s.lessons[l.id]?.done)
  const lessons = done.length ? done : [LESSONS[0]]
  if (kind === 'numbers') {
    const max = Math.max(20, ...lessons.map((l) => l.numbers?.[1] ?? 0))
    const knowsPrices = lessons.some((l) => l.exercises.some((e) => e.type === 'price'))
    const knowsTime = lessons.some((l) => l.exercises.some((e) => e.type === 'time'))
    const kinds: Exercise[] = [{ type: 'number', min: 0, max }]
    if (knowsPrices) kinds.push({ type: 'price' })
    if (knowsTime) kinds.push({ type: 'time' })
    return Array.from({ length: ROUND }, (_, i) => kinds[i % kinds.length])
  }
  const pool = lessons.flatMap((l) => l.exercises).filter((e) => e.type === kind)
  // phrases from finished lessons make extra listening / translation tasks
  const phrases = lessons.flatMap((l) => l.phrases)
  if (kind === 'listen') pool.push(...phrases.map((p): Exercise => ({ type: 'listen', fr: p.fr, de: p.de })))
  if (kind === 'translate') {
    pool.push(...phrases.map((p, i): Exercise =>
      i % 2 ? { type: 'translate', dir: 'fr-de', src: p.fr, answers: [p.de, ...(p.deAlt ?? [])] }
            : { type: 'translate', dir: 'de-fr', src: p.de, answers: [p.fr, ...(p.alt ?? [])], explain: p.note }))
  }
  return shuffle(pool).slice(0, ROUND)
}

export default function Practice() {
  const { kind } = useParams() as { kind: ExerciseKind }
  const nav = useNavigate()
  const [nonce, setNonce] = useState(0)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const round = useMemo(() => buildRound(kind), [kind, nonce])
  const [i, setI] = useState(0)
  const [correct, setCorrect] = useState(0)

  if (!TITLES[kind]) return null

  if (i >= round.length) {
    return (
      <div className="screen">
        <div className="empty" style={{ flex: 1, justifyContent: 'center' }}>
          <div className="dot done" style={{ width: 64, height: 64 }}><Check size={30} /></div>
          <div className="eyebrow">{TITLES[kind]}</div>
          <h2 className="display" style={{ color: 'var(--ink)' }}>{correct} / {round.length}</h2>
          <p style={{ margin: 0, fontSize: 16 }}>richtig. Fehler landen im Deck „Aus Fehlern“.</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, width: '100%', maxWidth: 300 }}>
            <button className="btn primary" onClick={() => { setNonce(nonce + 1); setI(0); setCorrect(0) }}>Noch eine Runde</button>
            <Link to="/" className="btn soft">Zur Übersicht</Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="screen">
      <SessionHeader done={i} total={round.length} onClose={() => nav('/')} />
      <div className="session-body" key={i}>
        <ExerciseView ex={round[i]} onDone={(ok) => { if (ok) setCorrect(correct + 1); setI(i + 1) }} />
      </div>
    </div>
  )
}

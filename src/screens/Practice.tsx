import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { LESSONS, sentenceOptsFor } from '../data/lessons'
import { expandForm, formsOf, PERSONS, pronounFor, TENSES, VERBS } from '../data/verbs'
import { sentenceExercise } from '../lib/sentence'
import type { Exercise, ExerciseKind } from '../data/types'
import { shuffle } from '../lib/check'
import { getState } from '../store'
import { ExerciseView } from '../components/Exercises'
import { SessionHeader } from '../components/ui'
import { Check } from '../components/Icons'

const TITLES: Record<ExerciseKind, string> = { listen: 'Hören', cloze: 'Lücken', translate: 'Übersetzen', numbers: 'Zahlen & Zeit', verbs: 'Verben', satz: 'Zufallssätze' }
const ROUND = 8

function buildRound(kind: ExerciseKind): Exercise[] {
  const s = getState()
  const done = LESSONS.filter((l) => s.lessons[l.id]?.done)
  const lessons = done.length ? done : [LESSONS[0]]
  if (kind === 'numbers') {
    // every number / price / time exercise from finished lessons – so big numbers come back too
    const kinds: Exercise[] = [{ type: 'number', min: 0, max: 20 }]
    for (const l of lessons) for (const e of l.exercises) {
      if (e.type === 'number' && !kinds.some((k) => k.type === 'number' && k.min === e.min && k.max === e.max)) kinds.push(e)
      if ((e.type === 'price' || e.type === 'time') && !kinds.some((k) => k.type === e.type && JSON.stringify(k) === JSON.stringify(e))) kinds.push(e)
    }
    return Array.from({ length: ROUND }, () => kinds[Math.floor(Math.random() * kinds.length)])
  }
  const opts = sentenceOptsFor(lessons)
  if (kind === 'satz') {
    // mostly freshly generated sentences, plus whole phrases from finished lessons
    const phrases = shuffle(lessons.flatMap((l) => l.phrases).filter((p) => p.fr.split(' ').length >= 3)).slice(0, 2)
    const gen = Array.from({ length: ROUND - phrases.length }, () => sentenceExercise(opts))
    return shuffle([...gen, ...phrases.map((p): Exercise => ({ type: 'build', de: p.de, fr: p.fr, alt: p.alt, explain: p.note }))])
  }
  if (kind === 'verbs') {
    const pairs = lessons.flatMap((l) => l.verbs ?? [])
    const drills: Exercise[] = shuffle(pairs.length ? pairs : [['être', 'present'], ['avoir', 'present']] as typeof pairs)
      .slice(0, ROUND / 2)
      .map(([v, t]) => {
        const p = Math.floor(Math.random() * 6)
        const variants = expandForm(formsOf(v, t)[p])
        const words = variants[0].split(' ')
        const prons = PERSONS[p].split(' / ')
        const pron = pronounFor(p, variants[0]) === "j'" ? "J'" : prons[Math.floor(Math.random() * prons.length)]
        const gaps = words.map(() => '___').join(' ')
        return {
          type: 'cloze',
          text: pron === "J'" ? `J'${gaps}` : `${pron[0].toUpperCase()}${pron.slice(1)} ${gaps}`,
          answers: words.map((_, k) => [...new Set(variants.map((x) => x.split(' ')[k]))]),
          de: `${VERBS[v].inf} – ${VERBS[v].de}`,
          hint: `${VERBS[v].inf} · ${TENSES[t]}`,
          explain: VERBS[v].note,
        }
      })
    const sentences = Array.from({ length: ROUND - drills.length }, () => sentenceExercise(opts, 'cloze'))
    return shuffle([...drills, ...sentences])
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

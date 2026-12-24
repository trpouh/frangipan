import { useMemo, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { course } from '../course'
import { sentenceOptsFor } from '../data/lessons'
import { hasVerbs } from '../data/cards'
import { expandForm, formsOf, pronounFor } from '../data/verbs'
import { everydayExercises, sentenceExercise } from '../lib/sentence'
import type { Exercise, ExerciseKind, Lesson } from '../data/types'
import { shuffle } from '../lib/check'
import { getState } from '../store'
import { ExerciseView } from '../components/Exercises'
import { SessionHeader } from '../components/ui'
import { AlmondRow } from '../components/Almond'
import Reward from '../components/Reward'

const TITLES: Record<ExerciseKind, string> = { listen: 'Hören', cloze: 'Lücken', translate: 'Übersetzen', numbers: 'Zahlen & Zeit', verbs: 'Verben', satz: 'Zufallssätze' }
const ROUND = 8

export function buildRound(kind: ExerciseKind): Exercise[] {
  const s = getState()
  const co = course()
  const done = co.lessons.filter((l) => s.lessons[l.id]?.done)
  const lessons = done.length ? done : [co.lessons[0]]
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
    if (!co.sentences) return []
    // half real conversation sentences, half freshly generated ones with everyday words (très, aussi, en fait, qui …)
    const everyday = everydayExercises(ROUND / 2)
    const gen = Array.from({ length: ROUND - everyday.length }, () => sentenceExercise({ ...opts, fillers: true }))
    return shuffle([...everyday, ...gen])
  }
  if (kind === 'verbs') {
    if (!hasVerbs(co)) return []
    const pairs = lessons.flatMap((l) => l.verbs ?? [])
    const pool = shuffle(pairs.length ? pairs : co.starterVerbs)
    // without generated sentences the whole round consists of drills (verbs may repeat with another person)
    const picked = co.sentences ? pool.slice(0, ROUND / 2) : Array.from({ length: ROUND }, (_, i) => pool[i % pool.length])
    const drills: Exercise[] = picked
      .map(([v, t]) => {
        const p = Math.floor(Math.random() * 6)
        const variants = expandForm(formsOf(v, t)[p])
        const words = variants[0].split(' ')
        const prons = co.persons[p].split(' / ')
        const pron = pronounFor(p, variants[0]) === "j'" ? "J'" : prons[Math.floor(Math.random() * prons.length)]
        const gaps = words.map(() => '___').join(' ')
        return {
          type: 'cloze',
          text: pron === "J'" ? `J'${gaps}` : `${pron[0].toUpperCase()}${pron.slice(1)} ${gaps}`,
          answers: words.map((_, k) => [...new Set(variants.map((x) => x.split(' ')[k]))]),
          de: `${co.verbs[v].inf} – ${co.verbs[v].de}`,
          hint: `${co.verbs[v].inf} · ${co.tenses[t]}`,
          explain: co.verbs[v].note,
        }
      })
    if (!co.sentences) return drills
    const sentences = Array.from({ length: ROUND - drills.length }, () => sentenceExercise(opts, 'cloze'))
    return shuffle([...drills, ...sentences])
  }
  const pool = exercisePool(lessons, kind)
  // nothing to practise yet (e.g. only a theory lesson finished): take the first lesson that has something
  for (const l of co.lessons) {
    if (pool.length) break
    pool.push(...exercisePool([l], kind))
  }
  return shuffle(pool).slice(0, ROUND)
}

function exercisePool(lessons: Lesson[], kind: ExerciseKind): Exercise[] {
  const pool = lessons.flatMap((l) => l.exercises).filter((e) => e.type === kind)
  // phrases from finished lessons make extra listening / translation tasks
  const phrases = lessons.flatMap((l) => l.phrases)
  if (kind === 'listen') pool.push(...phrases.map((p): Exercise => ({ type: 'listen', fr: p.fr, de: p.de, py: p.py })))
  if (kind === 'translate') {
    pool.push(...phrases.map((p, i): Exercise =>
      i % 2 ? { type: 'translate', dir: 'fr-de', src: p.fr, answers: [p.de, ...(p.deAlt ?? [])] }
            : { type: 'translate', dir: 'de-fr', src: p.de, answers: [p.fr, ...(p.py ? [p.py] : []), ...(p.alt ?? [])], explain: p.note }))
  }
  return pool
}

export default function Practice() {
  const { kind } = useParams() as { kind: ExerciseKind }
  const nav = useNavigate()
  const [nonce, setNonce] = useState(0)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const round = useMemo(() => buildRound(kind), [kind, nonce])
  const [i, setI] = useState(0)
  const [correct, setCorrect] = useState(0)

  if (!TITLES[kind] || (kind === 'satz' && !course().sentences) || (kind === 'verbs' && !hasVerbs())) return <Navigate to="/" replace />

  if (i >= round.length) {
    return (
      <div className="screen">
        <div className="empty milestone" style={{ flex: 1, justifyContent: 'center' }}>
          <Reward power={correct / round.length} />
          <AlmondRow good={correct} total={round.length} />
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

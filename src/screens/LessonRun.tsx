import { useMemo, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { course } from '../course'
import { lessonById, lessonNo, sentenceOptsFor } from '../data/lessons'
import { formsOf, pronounFor } from '../data/verbs'
import { lessonCards } from '../data/cards'
import type { Exercise, GrammarNote, GrammarQuiz, Lesson } from '../data/types'
import { shuffle } from '../lib/check'
import { formatNumber } from '../lib/numbers'
import { sentenceExercise } from '../lib/sentence'
import { completeLesson, getState, isUnlocked } from '../store'
import { ExerciseView } from '../components/Exercises'
import { Ruby, SessionHeader, SpeakButton } from '../components/ui'
import LessonDone from '../components/LessonDone'
import { Arrow, Bulb } from '../components/Icons'

function vocabQuestion(l: Lesson, it: Lesson['vocab'][number], i: number): Exercise {
  const others = shuffle(l.vocab.filter((v) => v !== it)).slice(0, 2)
  // tap-only lessons: just the two kinds with options to choose from
  switch (l.tap ? (i % 2) * 2 : i % 4) {
    case 0: {
      const options = shuffle([it.de, ...others.map((v) => v.de)])
      return { type: 'choose', prompt: `Was heißt «\u00a0${it.fr}\u00a0»\u00a0?`, options, answer: options.indexOf(it.de), speak: it.fr }
    }
    case 1: return { type: 'translate', dir: 'de-fr', src: it.de, answers: [it.fr, ...(it.alt ?? [])], explain: it.note }
    case 2: {
      const options = shuffle([it.fr, ...others.map((v) => v.fr)])
      return { type: 'choose', prompt: `Wie sagt man „${it.de}“?`, options, answer: options.indexOf(it.fr), explain: it.note }
    }
    default: return { type: 'translate', dir: 'fr-de', src: it.fr, answers: [it.de, ...(it.deAlt ?? [])], explain: it.note }
  }
}

/** Mixes generated vocabulary questions and random sentences into the authored exercises. */
function buildExercises(l: Lesson): Exercise[] {
  // pure vocabulary lessons: everything is generated from the word list + phrases
  if (l.kind === 'vocab') {
    const words = shuffle(l.vocab).slice(0, 10).map((it, i) => vocabQuestion(l, it, i))
    const phrases = shuffle(l.phrases).slice(0, 3).map((p, i): Exercise =>
      i % 2 ? { type: 'listen', fr: p.fr, de: p.de } : { type: 'build', de: p.de, fr: p.fr, alt: p.alt, explain: p.note })
    return [...l.exercises, ...shuffle([...words, ...phrases])]
  }
  if (l.kind === 'theory') return l.exercises
  const authored = [...l.exercises]
  const generated: Exercise[] = shuffle(l.vocab).slice(0, 3).map((it, i) => vocabQuestion(l, it, i))
  // lessons with verbs get two random sentences built from everything learned so far
  if (l.verbs?.length && course().sentences) {
    const lessons = course().lessons
    const opts = sentenceOptsFor(lessons.slice(0, lessons.indexOf(l) + 1))
    generated.push(sentenceExercise(opts, 'build'), sentenceExercise(opts, 'cloze'))
  }
  const out: Exercise[] = []
  while (authored.length || generated.length) {
    if (generated.length) out.push(generated.shift()!)
    out.push(...authored.splice(0, 2))
  }
  return out
}

export default function LessonRun() {
  const { id } = useParams()
  const lesson = lessonById(Number(id))
  if (!lesson || !isUnlocked(getState(), lesson.id)) return <Navigate to="/lektionen" replace />
  return <Run lesson={lesson} key={lesson.id} />
}

function Run({ lesson }: { lesson: Lesson }) {
  const nav = useNavigate()
  const [phase, setPhase] = useState<'intro' | 'ex' | 'done'>('intro')
  const exercises = useMemo(() => buildExercises(lesson), [lesson])
  const [i, setI] = useState(0)
  const [correct, setCorrect] = useState(0)
  const [result, setResult] = useState({ score: 0, cards: 0, numbers: 0 })

  if (phase === 'intro' && lesson.kind === 'theory') return <Theory lesson={lesson} onStart={() => setPhase('ex')} />
  if (phase === 'intro') return <Intro lesson={lesson} onStart={() => setPhase('ex')} />

  if (phase === 'done') return <LessonDone lesson={lesson} {...result} />

  const ex = exercises[i]
  const onDone = (ok: boolean) => {
    const c = correct + (ok ? 1 : 0)
    setCorrect(c)
    if (i + 1 >= exercises.length) {
      const sc = Math.round((c / exercises.length) * 100)
      // counted before they are added: repeating a lesson brings no new cards
      const { srs, settings } = getState()
      const added = lessonCards(lesson).filter((x) => !srs[x.id])
      setResult({ score: sc, cards: added.length, numbers: settings.numbers ? 0 : added.filter((x) => x.deck === 'numbers').length })
      completeLesson(lesson.id, sc)
      setPhase('done')
    } else setI(i + 1)
  }
  return (
    <div className="screen">
      <SessionHeader done={i} total={exercises.length} onClose={() => nav('/lektionen')} />
      <div className="session-body" key={i}>
        <ExerciseView ex={ex} onDone={onDone} />
      </div>
    </div>
  )
}

function Intro({ lesson, onStart }: { lesson: Lesson; onStart: () => void }) {
  const nav = useNavigate()
  const verbs = lesson.verbs ?? []
  return (
    <div className="screen">
      <SessionHeader done={0} total={1} label="Neu" onClose={() => nav('/lektionen')} />
      <div className="page-head" style={{ paddingBottom: 8 }}>
        <div className="eyebrow blue">Lektion {lessonNo(lesson)} · {lesson.unit}</div>
        <h1 className="display"><Ruby text={lesson.title} /></h1>
        <div className="sub">{lesson.topic}</div>
      </div>

      {lesson.numbers && (
        <div className="list">
          <div className="list-head" style={{ marginTop: 16 }}><div className="eyebrow ink">Zahlen {formatNumber(lesson.numbers[0])}–{formatNumber(lesson.numbers[1])}</div></div>
          <p className="muted" style={{ fontSize: 14, lineHeight: '20px' }}>
            {lesson.numberCards
              ? `${lesson.numberCards.length} wichtige Zahlen kommen als Karten in dein Zahlen-Deck – beim Hören kann jede Zahl im Bereich drankommen.`
              : 'Alle Zahlen in diesem Bereich kommen als Karten in dein Zahlen-Deck – einmal lesen & schreiben, einmal hören.'}
            {course().id === 'fr' && lesson.numbers[1] >= 70 && lesson.numbers[1] <= 100 && ' Merke: 70 = soixante-dix (60+10), 80 = quatre-vingts (4×20), 90 = quatre-vingt-dix.'}
          </p>
        </div>
      )}

      {lesson.grammar && lesson.grammar.length > 0 && (
        <div className="list">
          <div className="list-head" style={{ marginTop: 16 }}><div className="eyebrow ink">Grammatik</div><div className="small muted">{lesson.grammar.length} {lesson.grammar.length === 1 ? 'Regel' : 'Regeln'}</div></div>
          {lesson.grammar.map((g) => <Grammar note={g} key={g.title} />)}
        </div>
      )}

      {lesson.vocab.length > 0 && (
        <div className="list">
          <div className="list-head" style={{ marginTop: 16 }}><div className="eyebrow ink">Wörter</div><div className="small muted">{lesson.vocab.length}</div></div>
          {lesson.vocab.map((it) => (
            <div className="intro-word" key={it.fr}>
              <div className="fr">{it.fr}<SpeakButton text={it.fr} size={34} /></div>
              {it.py && <div className="reading" style={{ marginTop: -8 }}>{it.py}</div>}
              <div className="muted" style={{ marginTop: -6 }}>{it.de}</div>
              {it.note && <div className="small faint"><Ruby text={it.note} /></div>}
            </div>
          ))}
        </div>
      )}

      {lesson.phrases.length > 0 && (
        <div className="list">
          <div className="list-head" style={{ marginTop: 24 }}><div className="eyebrow ink">Phrasen</div><div className="small muted">{lesson.phrases.length}</div></div>
          {lesson.phrases.map((it) => (
            <div className="intro-word" key={it.fr}>
              <div className="fr">{it.fr}<SpeakButton text={it.fr} size={34} /></div>
              {it.py && <div className="reading" style={{ marginTop: -8 }}>{it.py}</div>}
              <div className="muted" style={{ marginTop: -6 }}>{it.de}</div>
              {it.note && <div className="note" style={{ marginTop: 4 }}><span><Ruby text={it.note} /></span></div>}
            </div>
          ))}
        </div>
      )}

      {verbs.length > 0 && (
        <div className="list">
          <div className="list-head" style={{ marginTop: 24 }}><div className="eyebrow ink">Konjugation</div></div>
          {verbs.map(([v, t]) => (
            <div key={v + t} style={{ padding: '14px 0', borderBottom: '1px solid var(--line)' }}>
              <div className="serif" style={{ fontSize: 20, fontWeight: 700 }}>{course().verbs[v].inf} <span className="muted" style={{ fontFamily: 'var(--sans)', fontSize: 14, fontWeight: 400 }}>· {course().verbs[v].de} · {course().tenses[t]}</span></div>
              <div className="conj" style={{ marginTop: 6 }}>
                {formsOf(v, t).map((f, i) => (
                  <div key={i}><span>{pronounFor(i, f) === "j'" ? "j'" : course().persons[i]}</span><span>{f}</span></div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="bottom" style={{ paddingTop: 28, position: 'sticky', bottom: 0, background: 'linear-gradient(transparent, #fff 24px)' }}>
        <button className="btn primary" onClick={onStart}>Übungen starten <Arrow /></button>
      </div>
    </div>
  )
}

/** Theory lessons explain one thing per page, followed by the questions. */
function Theory({ lesson, onStart }: { lesson: Lesson; onStart: () => void }) {
  const nav = useNavigate()
  const notes = lesson.grammar ?? []
  const [page, setPage] = useState(0)
  const last = page + 1 >= notes.length
  const go = (n: number) => {
    setPage(n)
    window.scrollTo(0, 0)
  }
  return (
    <div className="screen">
      <SessionHeader done={page} total={notes.length} onClose={() => nav('/lektionen')} />
      <div className="page-head" style={{ paddingBottom: 8 }}>
        <div className="eyebrow blue">Lektion {lessonNo(lesson)} · Kurz erklärt</div>
        <h1 className="display">{lesson.title}</h1>
      </div>
      <div className="list"><Grammar note={notes[page]} key={page} /></div>
      <div className="bottom" style={{ paddingTop: 28 }}>
        <button className="btn primary" onClick={() => (last ? onStart() : go(page + 1))}>{last ? 'Kurzes Quiz starten' : 'Weiter'} <Arrow /></button>
        {page > 0 && <button className="link-btn" onClick={() => go(page - 1)}>Zurück</button>}
      </div>
    </div>
  )
}

function Grammar({ note: g }: { note: GrammarNote }) {
  return (
    <div className="grammar">
      <div className="g-title"><Ruby text={g.title} /></div>
      <p><Ruby text={g.rule} /></p>
      {g.table && (
        <div className="g-table">
          {g.table.map(([a, b]) => <div key={a}><span><Ruby text={a} /></span><span><Ruby text={b} /></span></div>)}
        </div>
      )}
      {g.examples?.map((e) => (
        <div className="g-ex" key={e.fr}>
          <div className="fr">{e.fr}<SpeakButton text={e.fr} size={30} /></div>
          {e.py && <div className="reading">{e.py}</div>}
          <div className="muted small"><Ruby text={e.de} /></div>
        </div>
      ))}
      {g.trivia && (
        <div className="note">
          <b style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Bulb /> Wusstest du?</b>
          <span><Ruby text={g.trivia.replace(/« /g, '«\u00a0').replace(/ »/g, '\u00a0»')} /></span>
        </div>
      )}
      {g.quiz?.map((q) => <QuizQuestion key={q.q} quiz={q} />)}
    </div>
  )
}

/** A question about a grammar rule: answered by tapping, explained right away – no score, no card. */
function QuizQuestion({ quiz }: { quiz: GrammarQuiz }) {
  const [picked, setPicked] = useState<number | null>(null)
  const order = useMemo(() => shuffle(quiz.options.map((_, i) => i)), [quiz])
  return (
    <div className="g-quiz">
      <div className="q"><Ruby text={quiz.q} /></div>
      <div className="opts">
        {order.map((i) => (
          <button key={i} disabled={picked !== null}
            className={picked === null ? '' : i === quiz.answer ? 'ok' : i === picked ? 'bad' : ''}
            onClick={() => setPicked(i)}>
            <Ruby text={quiz.options[i]} />
          </button>
        ))}
      </div>
      {picked !== null && (
        <div className="explain"><b>{picked === quiz.answer ? 'Genau. ' : 'Nicht ganz. '}</b><Ruby text={quiz.explain} /></div>
      )}
    </div>
  )
}

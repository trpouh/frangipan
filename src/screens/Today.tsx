import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { course } from '../course'
import LangPicker from '../components/LangPicker'
import { openLogin } from '../components/LoginSheet'
import { lessonNo } from '../data/lessons'
import { useSync } from '../sync'
import { currentStreak, dueCards, nextLesson, useAppState, useNow } from '../store'
import { Arrow, Bolt, Gaps, Hash, Headphones, Shuffle, Translate, VerbIcon } from '../components/Icons'

const WEEKDAYS = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa']
const MONTHS = ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sep.', 'Okt.', 'Nov.', 'Dez.']

export default function Today() {
  const s = useAppState()
  const { lessons: LESSONS, text, sentences } = course()
  const { status, ready } = useSync()
  const now = useNow()
  // `now` only triggers the recount; the count itself always uses the current time
  const due = useMemo(() => dueCards(s), [s, now])
  const split = useMemo(() => {
    const c = { vocab: 0, phrase: 0, conj: 0, numbers: 0, mistakes: 0 }
    for (const d of due) c[d.deck]++
    return c
  }, [due])
  const lesson = nextLesson(s)
  const streak = currentStreak(s)
  const d = new Date()
  const hour = d.getHours()
  const greet = hour < 5 || hour >= 18 ? text.evening : text.morning
  const noLessons = !LESSONS.some((l) => s.lessons[l.id]?.done)

  return (
    <div className="screen with-tabs">
      {ready && status === 'signed-out' && (
        <div className="save-hint">
          <span>Nur auf diesem Gerät gespeichert</span>
          <button onClick={openLogin}>Sichern</button>
        </div>
      )}
      <div className="page-head">
        <div className="head-row">
          <div className="eyebrow">{WEEKDAYS[d.getDay()]}, {d.getDate()}. {MONTHS[d.getMonth()]}</div>
          <div style={{ display: 'flex', gap: 8 }}>
            {streak > 0 && <span className="streak" title={`${streak} ${streak === 1 ? 'Tag' : 'Tage'} am Stück`}><Bolt /> {streak}</span>}
            <LangPicker />
          </div>
        </div>
        <h1 className="display">{greet}<br /><em>{text.go}</em></h1>
      </div>

      {due.length > 0 ? (
        <div className="hero">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div className="eyebrow" style={{ color: 'var(--white)' }}>Heute fällig</div>
              <div className="big">{due.length}</div>
              <div style={{ fontSize: 15, color: 'var(--white)' }}>Karten · ca. {Math.max(1, Math.round(due.length * 0.2))} Min.</div>
            </div>
            <div className="split">
              {split.vocab > 0 && <div>Vokabeln <b>{split.vocab}</b></div>}
              {split.phrase > 0 && <div>Phrasen <b>{split.phrase}</b></div>}
              {split.conj > 0 && <div>Konjugation <b>{split.conj}</b></div>}
              {split.numbers > 0 && <div>Zahlen <b>{split.numbers}</b></div>}
              {split.mistakes > 0 && <div>Fehler <b>{split.mistakes}</b></div>}
            </div>
          </div>
          <Link to="/lernen" className="btn almond">Wiederholen starten <Arrow /></Link>
        </div>
      ) : (
        <div className="hero">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="eyebrow" style={{ color: 'var(--white)' }}>{noLessons ? 'Willkommen' : 'Alles wiederholt'}</div>
            <div className="done">
              {noLessons ? 'Starte mit Lektion 1 – danach landen die Wörter als Karten in deinen Decks.' : 'Keine Karten fällig. Zeit für eine neue Lektion?'}
            </div>
          </div>
          {lesson && <Link to={`/lektion/${lesson.id}`} className="btn almond">Lektion {lessonNo(lesson)} starten <Arrow /></Link>}
        </div>
      )}

      {lesson && (
        <div className="section">
          <div className="eyebrow">Weiter lernen</div>
          <Link to={`/lektion/${lesson.id}`} className="lesson-next">
            <div className="num-badge">{lessonNo(lesson)}</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
              <div className="serif" style={{ fontSize: 20, fontWeight: 600 }}>{lesson.title}</div>
              <div className="small muted" style={{ fontSize: 14 }}>{lesson.topic}</div>
              <div className="bar"><i style={{ width: `${(LESSONS.indexOf(lesson) / LESSONS.length) * 100}%` }} /></div>
            </div>
          </Link>
        </div>
      )}

      <div className="section">
        <div className="eyebrow">Schnell üben</div>
        <div className="tiles">
          {sentences && <Link to="/ueben/satz" className="tile"><Shuffle />Sätze</Link>}
          <Link to="/ueben/listen" className="tile"><Headphones />Hören</Link>
          <Link to="/ueben/translate" className="tile"><Translate />Übersetzen</Link>
        </div>
        <div className="tiles">
          <Link to="/ueben/cloze" className="tile"><Gaps />Lücken</Link>
          <Link to="/ueben/verbs" className="tile"><VerbIcon />Verben</Link>
          <Link to="/ueben/numbers" className="tile"><Hash />Zahlen</Link>
        </div>
      </div>
    </div>
  )
}

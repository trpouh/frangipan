import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { course } from '../course'
import PracticePicker from '../components/PracticePicker'
import SettingsButton from '../components/SettingsButton'
import { lessonNo } from '../data/lessons'
import { currentStreak, dueCards, nextLesson, useAppState, useNow } from '../store'
import { Arrow, Bolt, ChevronRight, TabBook } from '../components/Icons'

const WEEKDAYS = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa']
const MONTHS = ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sep.', 'Okt.', 'Nov.', 'Dez.']

export default function Today() {
  const s = useAppState()
  const { lessons: LESSONS, text, texts } = course()
  const now = useNow()
  // `now` only triggers the recount; the count itself always uses the current time
  const due = useMemo(() => dueCards(s), [s, now])
  const lesson = nextLesson(s)
  const streak = currentStreak(s)
  const d = new Date()
  const hour = d.getHours()
  const greet = hour < 5 || hour >= 18 ? text.evening : text.morning
  const noLessons = !LESSONS.some((l) => s.lessons[l.id]?.done)

  return (
    <div className="screen with-tabs">
      <div className="page-head">
        <div className="head-row">
          <div className="eyebrow">{WEEKDAYS[d.getDay()]}, {d.getDate()}. {MONTHS[d.getMonth()]}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {streak > 0 && <span className="streak" title={`${streak} ${streak === 1 ? 'Tag' : 'Tage'} am Stück`}><Bolt /> {streak}</span>}
            <SettingsButton />
          </div>
        </div>
        <h1 className="display">{greet}<br /><em>{text.go}</em></h1>
      </div>

      {due.length > 0 ? (
        <div className="hero">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div className="eyebrow" style={{ color: 'var(--white)' }}>Heute fällig</div>
            <div className="big">{due.length}</div>
            <div style={{ fontSize: 15, color: 'var(--white)' }}>{due.length === 1 ? 'Karte' : 'Karten'} · ca. {Math.max(1, Math.round(due.length * 0.2))} Min.</div>
          </div>
          <Link to="/lernen" className="btn almond">Wiederholen starten <Arrow /></Link>
        </div>
      ) : (
        <div className="hero">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="eyebrow" style={{ color: 'var(--white)' }}>{noLessons ? 'Willkommen' : 'Alles wiederholt'}</div>
            <div className="done">
              {noLessons ? 'Starte mit Lektion 1 – neue Wörter landen danach als Karten in deinen Decks.' : 'Keine Karten fällig. Zeit für eine neue Lektion?'}
            </div>
          </div>
          {lesson && <Link to={`/lektion/${lesson.id}`} className="btn almond">Lektion {lessonNo(lesson)} starten <Arrow /></Link>}
        </div>
      )}

      <div className="home-rows">
        {/* without due cards the blue card already offers the lesson */}
        {lesson && due.length > 0 && (
          <Link to={`/lektion/${lesson.id}`} className="home-card lesson">
            <span className="num-badge">{lessonNo(lesson)}</span>
            <span className="grow">
              <span className="eyebrow blue">Nächste Lektion</span>
              <span className="name">{lesson.title}</span>
              <span className="sub">{lesson.topic}</span>
            </span>
            <ChevronRight color="var(--blue)" />
          </Link>
        )}
        <PracticePicker />
        {texts.length > 0 && (
          <Link to="/lesen" className="home-card quick">
            <span className="round"><TabBook size={20} color="var(--ink)" /></span>
            <span className="grow">
              <span className="name">Lesen</span>
              <span className="sub">Kurze Texte, Wörter als Karten merken</span>
            </span>
            <ChevronRight color="var(--ink)" />
          </Link>
        )}
      </div>
    </div>
  )
}

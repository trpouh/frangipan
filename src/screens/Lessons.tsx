import { Link } from 'react-router-dom'
import { course } from '../course'
import { lessonNo } from '../data/lessons'
import { currentStreak, isUnlocked, nextLesson, useAppState } from '../store'
import { Bolt, Check, Lock } from '../components/Icons'
import { PageHead } from '../components/ui'

export default function Lessons() {
  const s = useAppState()
  const { lessons: LESSONS, verbs, name, text } = course()
  const done = LESSONS.filter((l) => s.lessons[l.id]?.done).length
  const current = nextLesson(s)
  const streak = currentStreak(s)
  const units = [...new Set(LESSONS.map((l) => l.unit))]

  return (
    <div className="screen with-tabs">
      <PageHead
        eyebrow={`Kurs ${name}`}
        title={text.lessons}
        sub={`Niveau A1 · ${done} von ${LESSONS.length} erledigt`}
        right={streak > 0 ? <span className="streak"><Bolt /> {streak} {streak === 1 ? 'Tag' : 'Tage'}</span> : undefined}
      />
      {units.map((u, ui) => {
        const ls = LESSONS.filter((l) => l.unit === u)
        const uDone = ls.filter((l) => s.lessons[l.id]?.done).length
        return (
          <div className="list" key={u} style={{ paddingBottom: 24 }}>
            <div className="list-head">
              <div className="eyebrow ink">Einheit {ui + 1} · {u}</div>
              <div className="small muted">{uDone} / {ls.length}</div>
            </div>
            {ls.map((l) => {
              const st = s.lessons[l.id]
              const unlocked = isUnlocked(s, l.id)
              const counts = [
                l.kind === 'vocab' && 'Wortschatz',
                l.kind === 'theory' ? 'Zum Verstehen, ohne Karten' : l.grammar?.length && 'Grammatik',
                l.vocab.length && `${l.vocab.length} Wörter`,
                l.phrases.length && `${l.phrases.length} Phrasen`,
                ...(l.verbs ?? []).map(([v]) => verbs[v].inf).filter((v, i, a) => a.indexOf(v) === i).slice(0, 2),
              ].filter(Boolean) as string[]
              if (current?.id === l.id) {
                return (
                  <div className="current-card" key={l.id}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                      <div className="dot current">{lessonNo(l)}</div>
                      <div className="grow" style={{ display: 'flex', flexDirection: 'column', gap: 2, flex: 1 }}>
                        <div className="serif" style={{ fontSize: 18, fontWeight: 600 }}>{l.title}</div>
                        <div className="small muted">{l.topic}</div>
                      </div>
                    </div>
                    <div className="chips" style={{ paddingLeft: 46 }}>
                      {counts.map((c) => <span className="chip" key={c}>{c}</span>)}
                    </div>
                    <Link to={`/lektion/${l.id}`} className="btn primary sm">Lektion starten</Link>
                  </div>
                )
              }
              const inner = (
                <>
                  <div className={`dot ${st?.done ? 'done' : 'locked'}`}>{st?.done ? <Check /> : lessonNo(l)}</div>
                  <div className="grow">
                    <div className="name">{l.title}</div>
                    <div className="meta">{l.topic}</div>
                  </div>
                  <div className="trail" style={{ color: 'var(--green)' }}>
                    {st?.done ? `${st.score}%` : !unlocked ? <Lock /> : null}
                  </div>
                </>
              )
              return unlocked ? (
                <Link to={`/lektion/${l.id}`} className="row" key={l.id}>{inner}</Link>
              ) : (
                <div className="row locked" key={l.id}>{inner}</div>
              )
            })}
          </div>
        )
      })}
    </div>
  )
}

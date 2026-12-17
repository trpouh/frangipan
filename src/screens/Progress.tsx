import { useMemo } from 'react'
import { course } from '../course'
import { maturity } from '../lib/srs'
import { activeCards, currentStreak, dayKey, useAppState } from '../store'
import { PageHead } from '../components/ui'
import SettingsButton from '../components/SettingsButton'

export default function Progress() {
  const s = useAppState()
  const { lessons: LESSONS, text } = course()
  const cards = useMemo(() => activeCards(s), [s])
  const mature = cards.filter((c) => maturity(s.srs[c.id]) === 'mature' && s.srs[c.id].reps > 0).length
  const today = s.days[dayKey()]
  const done = LESSONS.filter((l) => s.lessons[l.id]?.done).length
  const weeks = useMemo(() => {
    const out: { k: string; n: number }[] = []
    const d = new Date()
    // start on Monday four weeks ago
    const start = new Date(d)
    start.setDate(d.getDate() - ((d.getDay() + 6) % 7) - 21)
    for (let i = 0; i < 28; i++) {
      const x = new Date(start)
      x.setDate(start.getDate() + i)
      const day = s.days[dayKey(x)]
      out.push({ k: dayKey(x), n: day ? day.reviews + day.fresh + day.ex : -1 })
    }
    return out
  }, [s.days])

  return (
    <div className="screen with-tabs">
      <PageHead eyebrow="Dein Fortschritt" title={text.progress} sub={`${done} von ${LESSONS.length} Lektionen · ${cards.length} Karten`} right={<SettingsButton />} />
      <div className="stats">
        <div className="stat"><span className="small muted">Streak</span><b>{currentStreak(s)}</b><span className="small muted">Tage am Stück</span></div>
        <div className="stat"><span className="small muted">Heute</span><b>{(today?.reviews ?? 0) + (today?.fresh ?? 0)}</b><span className="small muted">Karten · {today?.ex ?? 0} Übungen</span></div>
        <div className="stat"><span className="small muted">Sitzt</span><b>{mature}</b><span className="small muted">Karten ≥ 21 Tage</span></div>
        <div className="stat"><span className="small muted">Lektionen</span><b>{done}</b><span className="small muted">von {LESSONS.length}</span></div>
      </div>

      <div className="section">
        <div className="eyebrow">Letzte 4 Wochen</div>
        <div className="heat">
          {['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((d) => <span key={d} className="small faint" style={{ textAlign: 'center', fontSize: 11 }}>{d}</span>)}
          {weeks.map((w) => (
            <i key={w.k} title={`${w.k}: ${Math.max(0, w.n)}`} style={{
              background: w.n < 0 ? 'var(--tile)' : w.n < 10 ? 'var(--blue-tint)' : w.n < 30 ? 'var(--blue-soft)' : 'var(--blue)',
              outline: w.k === dayKey() ? '2px solid var(--ink)' : undefined,
            }} />
          ))}
        </div>
      </div>
    </div>
  )
}

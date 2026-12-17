import { useEffect, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { course } from '../course'
import { lessonNo } from '../data/lessons'
import type { Lesson } from '../data/types'
import { AlmondCrack, AlmondIcon, calm } from './Almond'
import { Arrow } from './Icons'

/** Counts from 0 to `target` (slowing down at the end), starting after `delay` ms. */
function useCountUp(target: number, delay: number, duration = 900) {
  const [n, setN] = useState(() => (calm() ? target : 0))
  useEffect(() => {
    if (calm()) return
    let frame = 0
    const start = performance.now() + delay
    const step = (t: number) => {
      const p = Math.min(1, Math.max(0, (t - start) / duration))
      setN(Math.round(target * (1 - (1 - p) ** 3)))
      if (p < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [target, delay, duration])
  return n
}

/** Everything right: almonds rain over the whole screen once. */
function AlmondRain() {
  const [drops] = useState(() => Array.from({ length: 28 }, () => ({
    left: Math.random() * 100, size: 18 + Math.random() * 24, delay: 1300 + Math.random() * 1600,
    dur: 1500 + Math.random() * 1200, rot: (Math.random() - 0.5) * 900,
  })))
  if (calm()) return null
  return createPortal(
    <div className="burst-layer" aria-hidden="true">
      {drops.map((d, i) => (
        <span key={i} className="raindrop" style={{
          left: `${d.left}%`, '--rot': `${d.rot}deg`, animationDelay: `${d.delay}ms`, animationDuration: `${d.dur}ms`,
        } as CSSProperties}><AlmondIcon size={d.size} /></span>
      ))}
    </div>,
    document.body,
  )
}

/**
 * End of a lesson, one thing after the other: the almond cracks (0,9 s), headline, score, new cards, buttons.
 * `cards` = cards that are new for the learner, `numbers` = how many of them are in the numbers deck only.
 */
export default function LessonDone({ lesson, score, cards, numbers }: { lesson: Lesson; score: number; cards: number; numbers: number }) {
  const next = course().lessons[lessonNo(lesson)]
  const [great, good, low] = course().text.lessonDone
  const percent = useCountUp(score, 1500)
  const dealt = useCountUp(cards, 2100, 700)
  const at = (ms: number): CSSProperties => ({ animationDelay: `${ms}ms` })
  return (
    <div className="screen">
      <div className="empty lesson-done" style={{ flex: 1, justifyContent: 'center' }}>
        <div className="pulse"><AlmondCrack power={score / 100} /></div>
        <div className="eyebrow rise" style={at(1000)}>Lektion {lessonNo(lesson)} geschafft</div>
        <h2 className="display pop" style={{ color: 'var(--ink)', ...at(1100) }}>{score >= 80 ? great : score >= 50 ? good : low}</h2>

        <div className="results">
          <div className="result rise" style={at(1400)}>
            <b aria-label={`${score}%`}>{percent}%</b>
            <span>richtig</span>
            <div className="meter"><i style={{ width: `${percent}%` }} /></div>
          </div>
          {cards > 0 && (
            <div className="result rise" style={at(1550)}>
              <b aria-label={`${cards}`}>+{dealt}</b>
              <span>{cards === 1 ? 'neue Karte' : 'neue Karten'}</span>
              <div className="deal" aria-hidden="true">{[0, 1, 2].map((i) => <i key={i} style={at(2050 + i * 170)} />)}</div>
            </div>
          )}
        </div>
        {numbers > 0 && (
          <p className="small rise" style={{ margin: 0, lineHeight: '18px', ...at(2300) }}>
            {numbers === cards ? 'Die Zahlen' : `${numbers} davon sind Zahlen, die`} übst du im Zahlen-Deck unter „Karten“.
          </p>
        )}

        <div className="rise" style={{ display: 'flex', flexDirection: 'column', gap: 10, width: '100%', maxWidth: 300, marginTop: 8, ...at(1800) }}>
          {next && <Link to={`/lektion/${next.id}`} className="btn primary">Weiter: {next.title} <Arrow /></Link>}
          <Link to="/" className="btn soft">Zur Übersicht</Link>
        </div>
      </div>
      {score === 100 && <AlmondRain />}
    </div>
  )
}

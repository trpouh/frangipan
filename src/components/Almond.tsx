import { useCallback, useEffect, useId, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { Check } from './Icons'

// The almond from the app icon (public/mandel-icon.svg), in the icon's coordinates.
const BACK = 'M291.7 72.8 C236 130 151.5 205 151.5 297 C151.5 350 190 388 240 411 C262 400 285 250 291.7 72.8 Z'
const MID = 'M291.7 72.8 C250 128 182.6 220 182.6 315 C182.6 360 208 396 243 412 C262 400 285 250 291.7 72.8 Z'
const FRONT = 'M291.7 72.8 C333.2 98.6 363.4 167.6 360.3 246.7 C357.1 322.1 323.6 385.6 285.4 407.7 C245.5 430.7 215.2 407.7 213.7 340.5 C212.1 256.8 248.7 149.2 291.7 72.8 Z'

const Shape = () => (
  <>
    <path d={BACK} fill="var(--almond-deep)" />
    <path d={MID} fill="var(--almond-mid)" />
    <path d={FRONT} fill="var(--almond)" />
  </>
)

export const AlmondIcon = ({ size = 24 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="76 62 360 360" aria-hidden="true"><Shape /></svg>
)

// zigzag crack from top to bottom; each half is everything on one side of it
const CRACK = '290,76 262,135 292,185 246,238 282,292 240,345 252,410'

type Kind = 'almond' | 'shard' | 'crumb'
interface Piece { kind: Kind; dx: number; up: number; fall: number; rot: number; size: number; color: string; delay: number; dur: number; clip: string }
interface Burst { id: number; x: number; y: number; pieces: Piece[] }

const COLORS = ['var(--almond)', 'var(--almond-mid)', 'var(--almond-deep)', 'var(--almond-mid)', 'var(--blue)', 'var(--blue-soft)']
const SHARDS = ['polygon(0 20%, 100% 0, 70% 100%)', 'polygon(10% 0, 100% 45%, 30% 100%)', 'polygon(0 0, 90% 15%, 100% 80%, 25% 100%)']
const r = (a: number, b: number) => a + Math.random() * (b - a)

function makePieces(n: number): Piece[] {
  return Array.from({ length: n }, (_, i) => {
    const kind: Kind = i % 4 === 0 ? 'almond' : i % 4 === 3 ? 'crumb' : 'shard'
    const angle = r(-Math.PI * 0.95, -Math.PI * 0.05)
    const power = r(90, 260)
    return {
      kind,
      dx: Math.cos(angle) * power,
      up: Math.sin(angle) * power * 0.9,
      fall: r(260, 520),
      rot: r(-720, 720),
      size: kind === 'almond' ? r(22, 38) : kind === 'shard' ? r(10, 20) : r(4, 8),
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      delay: r(0, 70),
      dur: r(1300, 2000),
      clip: SHARDS[i % SHARDS.length],
    }
  })
}

export const calm = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** Lets almonds and shards fly out of an element. Render `layer`, call `burst(element, count)`. */
export function useBurst() {
  const [bursts, setBursts] = useState<Burst[]>([])
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const nextId = useRef(0)
  useEffect(() => {
    const t = timers.current
    return () => {
      t.forEach(clearTimeout)
      t.length = 0
    }
  }, [])
  const burst = useCallback((el: Element | null, n: number) => {
    if (!el || calm()) return
    const box = el.getBoundingClientRect()
    const id = nextId.current++
    setBursts((b) => [...b.slice(-4), { id, x: box.left + box.width / 2, y: box.top + box.height / 2, pieces: makePieces(n) }])
    timers.current.push(setTimeout(() => setBursts((b) => b.filter((x) => x.id !== id)), 2300))
  }, [])
  const layer = bursts.length > 0 && createPortal(
    <div className="burst-layer" aria-hidden="true">
      {bursts.map((b) => (
        <div key={b.id} style={{ position: 'absolute', left: b.x, top: b.y }}>
          {b.pieces.map((p, i) => (
            <span key={i} className="piece" style={{
              '--dx': `${p.dx}px`, '--up': `${p.up}px`, '--fall': `${p.fall}px`, '--rot': `${p.rot}deg`,
              animationDelay: `${p.delay}ms`, animationDuration: `${p.dur}ms`,
            } as CSSProperties}>
              {p.kind === 'almond'
                ? <AlmondIcon size={p.size} />
                : <i style={{ width: p.size, height: p.size, background: p.color, clipPath: p.kind === 'shard' ? p.clip : undefined, borderRadius: p.kind === 'crumb' ? '50%' : undefined }} />}
            </span>
          ))}
        </div>
      ))}
    </div>,
    document.body,
  )
  return { burst, layer }
}

const CRACK_AT = 900

/**
 * Reward for a finished review or lesson: the icon's almond shakes, cracks open and bursts.
 * Tapping it afterwards lets more almonds fly. `power` (0–1) scales the number of pieces.
 */
export function AlmondCrack({ power = 1 }: { power?: number }) {
  const ref = useRef<HTMLButtonElement>(null)
  const clip = useId()
  const { burst, layer } = useBurst()
  useEffect(() => {
    const t = setTimeout(() => burst(ref.current, Math.round(18 + 30 * power)), CRACK_AT)
    return () => clearTimeout(t)
  }, [burst, power])

  return (
    <>
      <button ref={ref} type="button" className="crack" aria-label="Mandel knacken" onClick={() => burst(ref.current, 14)}>
        <svg viewBox="40 40 432 400" aria-hidden="true">
          <defs>
            <clipPath id={`${clip}l`}><polygon points={`-60,40 290,40 ${CRACK} 252,440 -60,440`} /></clipPath>
            <clipPath id={`${clip}r`}><polygon points={`572,40 290,40 ${CRACK} 252,440 572,440`} /></clipPath>
          </defs>
          <g className="shake">
            <g className="half left"><g clipPath={`url(#${clip}l)`}><Shape /></g></g>
            <g className="half right"><g clipPath={`url(#${clip}r)`}><Shape /></g></g>
            <polyline className="line" points={CRACK} pathLength={1} />
          </g>
        </svg>
        <span className="dot done kernel"><Check size={28} /></span>
      </button>
      {layer}
    </>
  )
}

/** End of a practice round: one almond drops in per task, the solved ones in full colour. */
export function AlmondRow({ good, total }: { good: number; total: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const { burst, layer } = useBurst()
  const perfect = total > 0 && good === total
  useEffect(() => {
    if (!perfect) return
    const t = setTimeout(() => burst(ref.current, 24), 500 + total * 110)
    return () => clearTimeout(t)
  }, [burst, perfect, total])
  return (
    <>
      <div ref={ref} className="almond-row" role="img" aria-label={`${good} von ${total} richtig`}>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={i < good ? '' : 'missed'} style={{ animationDelay: `${i * 110}ms` }}><AlmondIcon size={46} /></span>
        ))}
      </div>
      {layer}
    </>
  )
}

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { diff, markTyped, type Verdict } from '../lib/check'
import { comboWithCurrent, isMilestone, resetCombo } from '../lib/combo'
import { readingParts } from '../lib/reading'
import { speak } from '../lib/speech'
import { course } from '../course'
import { getState } from '../store'
import { useBurst } from './Almond'
import { Bolt, Check, Close, Eye, EyeOff, Speaker } from './Icons'

export function SessionHeader({ done, total, label, onClose }: { done: number; total: number; label?: string; onClose?: () => void }) {
  const nav = useNavigate()
  useEffect(resetCombo, [])
  const pct = total ? Math.min(100, (done / total) * 100) : 0
  return (
    <div className="session-head">
      <button aria-label="Beenden" onClick={() => (onClose ? onClose() : nav(-1))} style={{ display: 'flex' }}>
        <Close />
      </button>
      <div className="progress"><i style={{ width: `${pct}%` }} /></div>
      <div className="count">{label ?? `${Math.min(done + 1, total)}/${total}`}</div>
    </div>
  )
}

export function SpeakButton({ text, size = 40, auto }: { text: string; size?: number; auto?: boolean }) {
  useEffect(() => {
    if (auto) {
      const t = setTimeout(() => speak(text, { slow: getState().settings.slowAudio }), 250)
      return () => clearTimeout(t)
    }
  }, [text, auto])
  return (
    <button
      type="button"
      className="speak"
      style={{ width: size, height: size }}
      aria-label="Vorlesen"
      onClick={() => speak(text, { slow: getState().settings.slowAudio })}
    >
      <Speaker size={size * 0.45} />
    </button>
  )
}

/** Text with the pronunciation above every Chinese word; other languages stay as they are. */
export function Ruby({ text }: { text: string }) {
  return <>{readingParts(text).map((p, i) => (p.py ? <ruby key={i}>{p.t}<rt>{p.py}</rt></ruby> : p.t))}</>
}

export function TypeInput({
  value, onChange, onSubmit, placeholder = 'Antwort tippen …', numeric, autoFocus = true, accents = true, keys, actions,
}: {
  value: string
  onChange: (v: string) => void
  onSubmit: () => void
  placeholder?: string
  numeric?: boolean
  autoFocus?: boolean
  accents?: boolean
  /** extra keys below the input; default: the course's accents, none for numeric input */
  keys?: string[]
  /** buttons shown directly below the input, above the accent keys */
  actions?: ReactNode
}) {
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (autoFocus) ref.current?.focus()
  }, [autoFocus])
  const extraKeys = keys ?? (accents && !numeric ? course().accents : [])
  const insert = (ch: string) => {
    const el = ref.current
    if (!el) return onChange(value + ch)
    const a = el.selectionStart ?? value.length, b = el.selectionEnd ?? value.length
    const next = value.slice(0, a) + ch + value.slice(b)
    onChange(next)
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(a + ch.length, a + ch.length)
    })
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="type-field">
        <input
          ref={ref}
          value={value}
          placeholder={placeholder}
          inputMode={numeric ? 'decimal' : 'text'}
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          lang={course().id}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              onSubmit()
            }
          }}
        />
      </div>
      {actions}
      {extraKeys.length > 0 && (
        <div className="accents">
          {extraKeys.map((a) => (
            <button key={a} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => insert(a)}>
              {a}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

const VERDICT_LABEL: Record<Verdict, string> = {
  correct: 'Richtig',
  accent: 'Akzent fehlt',
  typo: 'Tippfehler',
  wrong: 'Deine Eingabe',
}

/** The typed answer with only the mistakes struck out. */
export function Marked({ typed, solution }: { typed: string; solution: string }) {
  return <>{markTyped(typed, solution).map((p, i) => <span key={i} className={p.bad ? 'diff-del' : undefined}>{p.t}</span>)}</>
}

export function TypedResult({ typed, solution, verdict }: { typed: string; solution: string; verdict: Verdict }) {
  const cls = verdict === 'correct' ? 'ok' : verdict === 'wrong' ? 'bad' : 'near'
  return (
    <div className={`typed ${cls} ${typed.trim().length > 16 ? 'long' : ''}`}>
      {verdict === 'correct' ? (
        <span className="dot done" style={{ width: 22, height: 22 }}><Check size={12} /></span>
      ) : verdict === 'wrong' ? (
        <Close size={18} color="var(--red)" />
      ) : null}
      <span>
        {verdict === 'correct'
          ? typed
          : verdict === 'wrong' && typed.trim()
            ? <Marked typed={typed} solution={solution} />
          : typed.trim()
            ? diff(typed.trim(), solution).map((p, i) =>
                p.k === 'same' ? <span key={i}>{p.t}</span> : <span key={i} className={p.k === 'del' ? 'diff-del' : 'diff-ins'}>{p.t}</span>,
              )
            : <span className="faint">(leer)</span>}
      </span>
      <span className="lbl">{verdict === 'accent' && course().reading ? 'Ton fehlt' : VERDICT_LABEL[verdict]}</span>
    </div>
  )
}

/** `revealed` = the learner asked for the solution: neutral look, counts as not solved; `onHide` goes back to answering */
export function FeedbackSheet({ ok, revealed, title, children, onNext, onHide, extra }: { ok: boolean; revealed?: boolean; onHide?: () => void; title: string; children?: ReactNode; onNext: () => void; extra?: ReactNode }) {
  const btn = useRef<HTMLButtonElement>(null)
  const head = useRef<HTMLDivElement>(null)
  const { burst, layer } = useBurst()
  const [combo] = useState(() => (ok && !revealed ? comboWithCurrent() : 0))
  const milestone = isMilestone(combo)
  useEffect(() => {
    btn.current?.focus()
    if (!milestone) return
    // wait until the sheet has slid in
    const t = setTimeout(() => burst(head.current, 16), 230)
    return () => clearTimeout(t)
  }, [burst, milestone])
  return (
    <div className={`sheet ${revealed ? 'shown' : ok ? 'ok' : 'bad'}`}>
      <div className="head" ref={head}>
        <div className="badge">{revealed ? <Eye size={20} color="#fff" /> : ok ? <Check size={18} /> : <Close size={16} color="#fff" />}</div>
        <h3>{revealed ? course().text.solution : title}</h3>
        {milestone && <span className="combo"><Bolt /> {combo} am Stück</span>}
        {revealed && onHide && (
          <button className="link-btn" style={{ marginLeft: 'auto' }} aria-label="Lösung verbergen" onClick={onHide}><EyeOff size={20} /> Verbergen</button>
        )}
      </div>
      {children}
      <div style={{ display: 'flex', gap: 10 }}>
        {extra}
        <button ref={btn} className={`btn ${revealed ? 'primary' : ok ? 'green' : 'red'}`} style={{ flex: 1 }} onClick={onNext}>
          Weiter
        </button>
      </div>
      {layer}
    </div>
  )
}

const pick = (a: string[]) => a[Math.floor(Math.random() * a.length)]
export const praise = () => pick(course().text.praise)
export const almost = () => pick(course().text.almost)

export function PageHead({ eyebrow, title, sub, right }: { eyebrow: string; title: ReactNode; sub?: ReactNode; right?: ReactNode }) {
  return (
    <div className="page-head">
      <div className="head-row">
        <div className="eyebrow">{eyebrow}</div>
        {right}
      </div>
      <h1 className="display">{title}</h1>
      {sub && <div className="sub">{sub}</div>}
    </div>
  )
}

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { course } from '../course'
import { hasVerbs } from '../data/cards'
import { ChevronRight, Gaps, Hash, Headphones, Shuffle, Translate, VerbIcon } from './Icons'

/** Card on the home screen that opens the choice of exercises. */
export default function PracticePicker() {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!open) return
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [open])
  return (
    <>
      <button className="home-card quick" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <span className="round"><Shuffle size={20} color="var(--ink)" /></span>
        <span className="grow">
          <span className="name">Schnell üben</span>
          <span className="sub">Kurze Runde zwischendurch</span>
        </span>
        <ChevronRight color="var(--ink)" />
      </button>
      {open && (
        <div className="modal-bg" onClick={() => setOpen(false)}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="practice-title" onClick={(e) => e.stopPropagation()}>
            <h2 className="title" id="practice-title">Schnell üben</h2>
            <div className="tiles practice">
              {course().sentences && <Link to="/ueben/satz" className="tile"><Shuffle />Sätze</Link>}
              <Link to="/ueben/listen" className="tile"><Headphones />Hören</Link>
              <Link to="/ueben/translate" className="tile"><Translate />Übersetzen</Link>
              <Link to="/ueben/cloze" className="tile"><Gaps />Lücken</Link>
              {hasVerbs() && <Link to="/ueben/verbs" className="tile"><VerbIcon />Verben</Link>}
              <Link to="/ueben/numbers" className="tile"><Hash />Zahlen</Link>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

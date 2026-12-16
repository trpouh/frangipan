import { useEffect, useState } from 'react'
import { COURSES, LANGS, setLang, useLang } from '../course'
import { lessonNo } from '../data/lessons'
import type { LangId } from '../data/types'
import { activeCards, dueCards, nextLesson, useAppState, type AppState } from '../store'
import { Check, ChevronDown } from './Icons'

export function LangOption({ lang, sub, on, big, onClick }: { lang: LangId; sub: string; on: boolean; big?: boolean; onClick: () => void }) {
  return (
    <button type="button" role="radio" aria-checked={on} className={`lang ${on ? 'on' : ''} ${big ? 'big' : ''}`} onClick={onClick}>
      <span className="grow">
        <span className="name">{COURSES[lang].name}</span>
        <span className="sub">{sub}</span>
      </span>
      <span className="radio">{on && <Check size={14} color="var(--ink)" />}</span>
    </button>
  )
}

function summary(s: AppState, lang: LangId) {
  const c = COURSES[lang]
  if (!activeCards(s, c).length && !c.lessons.some((l) => s.lessons[l.id]?.done)) return 'Noch nicht begonnen'
  const next = nextLesson(s, c)
  const due = dueCards(s, undefined, Date.now(), c).length
  return `${next ? `Lektion ${lessonNo(next, c.lessons)}` : 'Alle Lektionen erledigt'} · ${due} ${due === 1 ? 'Karte' : 'Karten'} fällig`
}

/** Pill in the home header that opens „Sprache wechseln“. */
export default function LangPicker() {
  const s = useAppState()
  const lang = useLang()
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!open) return
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [open])
  return (
    <>
      <button className="lang-pill" aria-haspopup="dialog" aria-label="Sprache wechseln" onClick={() => setOpen(true)}>
        {COURSES[lang ?? 'fr'].name} <ChevronDown />
      </button>
      {open && (
        <div className="modal-bg" onClick={() => setOpen(false)}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="lang-title" onClick={(e) => e.stopPropagation()}>
            <h2 className="title" id="lang-title">Sprache wechseln</h2>
            <div role="radiogroup" aria-labelledby="lang-title" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {LANGS.map((l) => (
                <LangOption key={l} lang={l} sub={summary(s, l)} on={l === lang} onClick={() => {
                  setOpen(false)
                  if (l !== lang) setLang(l)
                }} />
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  )
}

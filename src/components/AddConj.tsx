import { useState } from 'react'
import { course } from '../course'
import { conjCards } from '../data/cards'
import type { StoryPart, TenseId } from '../data/types'
import { expandForm, formsOf, pronounFor } from '../data/verbs'
import { personInText, type Picked } from '../lib/selection'
import { addConj, useAppState } from '../store'
import { Close } from './Icons'

/** Turns verbs of a text into conjugation cards: choose the tense and the persons. */
export default function AddConj({ verbs, parts, onClose }: { verbs: Picked['verbs']; parts: StoryPart[]; onClose: () => void }) {
  const s = useAppState()
  const c = course()
  const [verb, setVerb] = useState(verbs[0])
  const [tense, setTense] = useState<TenseId>(verb.tense)
  // everything new is ticked, so only the persons to leave out are stored
  const [skip, setSkip] = useState<number[]>([])
  const v = c.verbs[verb.key]
  const tenses = (Object.keys(c.tenses) as TenseId[]).filter((t) => t !== 'passe' || v.passe)
  const forms = formsOf(verb.key, tense)
  const cards = conjCards(verb.key, tense)
  const here = tense === verb.tense ? personInText(parts, verb.part, forms.map(expandForm)) : -1
  const chosen = cards.flatMap((card, i) => (s.srs[card.id] || skip.includes(i) ? [] : [i]))
  const allThere = cards.every((card) => s.srs[card.id])

  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal" role="dialog" aria-label={`${v.inf} konjugieren`} onClick={(e) => e.stopPropagation()}>
        {verbs.length > 1 && (
          <div className="chips">
            {verbs.map((x) => (
              <button key={x.key} className={`filter ${x.key === verb.key ? 'on' : ''}`} onClick={() => { setVerb(x); setTense(x.tense); setSkip([]) }}>{c.verbs[x.key].inf}</button>
            ))}
          </div>
        )}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h2 className="title" lang={c.id}>{v.inf}</h2>
            <div className="muted">{v.de}</div>
          </div>
          <button onClick={onClose} aria-label="Schließen"><Close /></button>
        </div>
        {tenses.length > 1 && (
          <div className="seg wide">
            {tenses.map((t) => <button key={t} className={t === tense ? 'on' : ''} aria-pressed={t === tense} onClick={() => { setTense(t); setSkip([]) }}>{c.tenses[t]}</button>)}
          </div>
        )}
        <div className="persons">
          {forms.map((form, i) => {
            const have = !!s.srs[cards[i].id]
            const on = chosen.includes(i)
            return (
              <label key={i} className={[have && 'have', !on && 'off', i === here && 'here'].filter(Boolean).join(' ')}>
                <span className="who" lang={c.id}>{pronounFor(i, form)}</span>
                <span className="form" lang={c.id}>{form}</span>
                {have ? <span className="mark">schon da</span> : <>
                  {i === here && <span className="mark">im Text</span>}
                  <input type="checkbox" checked={on} onChange={() => setSkip(on ? [...skip, i] : skip.filter((x) => x !== i))} />
                </>}
              </label>
            )
          })}
        </div>
        <button className="btn primary" disabled={!chosen.length} onClick={() => { addConj(verb.key, tense, chosen); onClose() }}>
          {allThere ? 'Alle Karten sind schon da' : chosen.length ? `${chosen.length} ${chosen.length === 1 ? 'Karte' : 'Karten'} anlegen` : 'Keine Person gewählt'}
        </button>
      </div>
    </div>
  )
}

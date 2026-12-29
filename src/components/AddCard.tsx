import { useState } from 'react'
import { course } from '../course'
import { pinyinMarks } from '../lib/check'
import { addCustom } from '../store'
import { Close } from './Icons'

export interface CardDraft {
  deck: 'vocab' | 'phrase'
  fr: string
  de: string
  py?: string
}

/** Form for an own card; `draft` fills it in with what was selected in a text. */
export default function AddCard({ draft, onClose }: { draft?: CardDraft; onClose: () => void }) {
  const [deck, setDeck] = useState(draft?.deck ?? 'vocab')
  const [fr, setFr] = useState(draft?.fr ?? '')
  const [de, setDe] = useState(draft?.de ?? '')
  const [note, setNote] = useState('')
  const [py, setPy] = useState(draft?.py ?? '')
  const ok = fr.trim() && de.trim()
  const save = () => {
    if (!ok) return
    addCustom({ fr: fr.trim(), de: de.trim(), note: note.trim() || undefined, py: pinyinMarks(py.trim()) || undefined }, deck)
    onClose()
  }
  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 className="title">Neue Karte</h2>
          <button onClick={onClose} aria-label="Schließen"><Close /></button>
        </div>
        <div className="seg" style={{ alignSelf: 'flex-start' }}>
          <button className={deck === 'vocab' ? 'on' : ''} onClick={() => setDeck('vocab')}>Vokabel</button>
          <button className={deck === 'phrase' ? 'on' : ''} onClick={() => setDeck('phrase')}>Phrase</button>
        </div>
        <div className="field"><label>{course().name}</label><input autoFocus={!draft} lang={course().id} value={fr} onChange={(e) => setFr(e.target.value)} placeholder={course().text.sampleCard[0]} /></div>
        {course().reading && (
          <div className="field"><label>Pinyin (optional)</label><input lang="zh-Latn" value={py} onChange={(e) => setPy(e.target.value)} placeholder="miànbāo diàn oder mian4bao1 dian4" autoCapitalize="off" autoCorrect="off" spellCheck={false} /></div>
        )}
        <div className="field"><label>Deutsch</label><input autoFocus={!!draft} value={de} onChange={(e) => setDe(e.target.value)} placeholder={course().text.sampleCard[1]} />
          {draft?.deck === 'phrase' && <span className="small muted">Wort für Wort übersetzt – bitte anpassen.</span>}
        </div>
        <div className="field"><label>Notiz (optional)</label><input value={note} onChange={(e) => setNote(e.target.value)} placeholder="z. B. Merkhilfe" onKeyDown={(e) => e.key === 'Enter' && save()} /></div>
        <p className="small muted" style={{ margin: 0 }}>Wird in beide Richtungen abgefragt.</p>
        <button className="btn primary" disabled={!ok} onClick={save}>Karte anlegen</button>
      </div>
    </div>
  )
}

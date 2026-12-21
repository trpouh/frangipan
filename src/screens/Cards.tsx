import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { course } from '../course'
import { decks } from '../data/cards'
import type { CardDef, DeckId } from '../data/types'
import { normalize, pinyinMarks } from '../lib/check'
import { maturity, formatDelay } from '../lib/srs'
import { activeCards, addCustom, currentStreak, deleteCustom, dueCards, useAppState, useNow, type AppState } from '../store'
import { Back, Bolt, Close, Plus, Search } from '../components/Icons'
import { PageHead } from '../components/ui'

type Filter = 'all' | 'due' | 'hard' | 'new'
const FILTERS: [Filter, string][] = [['all', 'Alle'], ['due', 'Fällig'], ['hard', 'Schwierig'], ['new', 'Neu']]

function matches(s: AppState, c: CardDef, f: Filter, q: string, now: number) {
  const st = s.srs[c.id]
  if (f === 'due' && st.due > now) return false
  if (f === 'hard' && !(st.lapses >= 2 || st.ease < 2.1)) return false
  if (f === 'new' && st.reps > 0) return false
  if (q) {
    const hay = normalize([c.prompt, ...c.answers, c.conj?.verb ?? ''].join(' '), false)
    if (!hay.includes(normalize(q, false))) return false
  }
  return true
}

export default function Cards() {
  const s = useAppState()
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [adding, setAdding] = useState(false)
  const cards = useMemo(() => activeCards(s), [s])
  const tick = useNow()
  const due = useMemo(() => dueCards(s), [s, tick])
  const streak = currentStreak(s)
  const now = Date.now()
  const listing = q.trim() || filter !== 'all'
  const results = useMemo(() => (listing ? (filter === 'due' ? due : cards).filter((c) => matches(s, c, filter, q.trim(), now)) : []), [listing, cards, due, s, filter, q, now])

  return (
    <div className="screen with-tabs">
      <PageHead
        eyebrow="Deine Decks"
        title={course().text.cards}
        sub={`${cards.length.toLocaleString('de-DE')} Karten · ${due.length} heute fällig`}
        right={streak > 0 ? <span className="streak"><Bolt /> {streak} {streak === 1 ? 'Tag' : 'Tage'}</span> : undefined}
      />
      <div className="pad" style={{ display: 'flex', flexDirection: 'column', gap: 14, paddingBottom: 16 }}>
        <div style={{ display: 'flex', gap: 10 }}>
          <label className="search">
            <Search />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Wort oder Phrase suchen" />
            {q && <button onClick={() => setQ('')} aria-label="Leeren"><Close size={16} color="var(--faint)" /></button>}
          </label>
          <button className="icon-btn" aria-label="Karte hinzufügen" onClick={() => setAdding(true)}><Plus /></button>
        </div>
        <div className="chips">
          {FILTERS.map(([f, label]) => (
            <button key={f} className={`filter ${filter === f ? 'on' : ''}`} onClick={() => setFilter(f)}>{label}</button>
          ))}
        </div>
      </div>

      {listing ? (
        <div className="list">
          <div className="list-head"><div className="eyebrow ink">{results.length} Treffer</div></div>
          {results.slice(0, 200).map((c) => <CardRow key={c.id} c={c} s={s} now={now} />)}
          {results.length === 0 && <div className="empty">Keine Karten gefunden.</div>}
        </div>
      ) : cards.length === 0 ? (
        <div className="empty">
          <p style={{ margin: 0 }}>Noch keine Karten. Schließ eine Lektion ab oder leg mit + eine eigene Karte an.</p>
          <Link to="/lektionen" className="btn primary" style={{ maxWidth: 260 }}>Zu den Lektionen</Link>
        </div>
      ) : (
        <div className="list">
          <div className="list-head">
            <div className="eyebrow ink">Decks</div>
            <div className="eyebrow">Fällig</div>
          </div>
          {decks().map((d) => {
            const dc = cards.filter((c) => c.deck === d.id)
            const n = { new: 0, learning: 0, mature: 0 }
            for (const c of dc) n[maturity(s.srs[c.id]?.reps ? s.srs[c.id] : undefined)]++
            const dd = dueCards(s, d.id).length
            const optional = d.id === 'numbers' && !s.settings.numbers
            return (
              <Link to={`/karten/${d.id}`} className="row" key={d.id} style={{ padding: '12px 0' }}>
                <div className="grow" style={{ gap: 7 }}>
                  <div>
                    <div className="name" style={{ fontSize: 19 }}>{d.name}</div>
                    <div className="meta">{dc.length} Karten · {optional ? 'nicht in der Wiederholung' : d.meta}</div>
                  </div>
                  <div className="stack">
                    {dc.length === 0 ? <i style={{ flex: 1, background: 'var(--line)' }} /> : <>
                      <i style={{ flex: n.mature, background: 'var(--blue)' }} />
                      <i style={{ flex: n.learning, background: 'var(--blue-soft)' }} />
                      <i style={{ flex: n.new, background: 'var(--line)' }} />
                    </>}
                  </div>
                </div>
                <div className={`due ${dd === 0 || optional ? 'zero' : d.id === 'mistakes' ? 'red' : ''}`}>{dd || '–'}</div>
              </Link>
            )
          })}
          <div style={{ display: 'flex', gap: 16, paddingTop: 10 }}>
            {[['var(--blue)', 'Sitzt'], ['var(--blue-soft)', 'In Lernphase'], ['var(--line)', 'Neu']].map(([c, l]) => (
              <div key={l} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <i style={{ width: 10, height: 5, borderRadius: 3, background: c, display: 'block' }} />
                <span className="small muted" style={{ fontSize: 12 }}>{l}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      {adding && <AddCard onClose={() => setAdding(false)} />}
    </div>
  )
}

function CardRow({ c, s, now }: { c: CardDef; s: AppState; now: number }) {
  const st = s.srs[c.id]
  const m = maturity(st.reps ? st : undefined)
  const front = c.kind === 'num-listen' ? `🔊 ${c.speak}` : c.prompt
  return (
    <div className="row" style={{ alignItems: 'flex-start' }}>
      <div className="grow">
        <div className="name" style={{ fontSize: 17 }}>{c.conj ? `${c.conj.verb}: ${c.prompt.replace(' — ?', '')}` : front}</div>
        <div className="meta">{c.answers[0]}</div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6, flexShrink: 0 }}>
        <span className="small" style={{ color: m === 'mature' ? 'var(--blue)' : m === 'new' ? 'var(--faint)' : 'var(--muted)', fontWeight: 600 }}>
          {m === 'new' ? 'Neu' : st.due <= now ? 'Fällig' : `in ${formatDelay(st.due - now)}`}
        </span>
        {c.custom && (
          <button className="small faint" onClick={() => confirm('Karte löschen?') && deleteCustom(c.id)}>Löschen</button>
        )}
      </div>
    </div>
  )
}

export function DeckDetail() {
  const { deck } = useParams() as { deck: DeckId }
  const nav = useNavigate()
  const s = useAppState()
  const info = decks().find((d) => d.id === deck)
  const cards = useMemo(() => activeCards(s).filter((c) => c.deck === deck), [s, deck])
  const tick = useNow()
  const due = useMemo(() => dueCards(s, deck), [s, deck, tick])
  const [q, setQ] = useState('')
  const now = Date.now()
  if (!info) return null
  const shown = q ? cards.filter((c) => matches(s, c, 'all', q, now)) : cards
  return (
    <div className="screen with-tabs">
      <div className="session-head" style={{ paddingTop: 16 }}>
        <button onClick={() => nav('/karten')} aria-label="Zurück" style={{ display: 'flex' }}><Back /></button>
      </div>
      <PageHead eyebrow="Deck" title={info.name} sub={`${cards.length} Karten · ${due.length} fällig`} />
      <div className="pad" style={{ display: 'flex', flexDirection: 'column', gap: 14, paddingBottom: 16 }}>
        <Link to={`/lernen?deck=${deck}`} className={`btn ${due.length ? 'primary' : 'soft'}`} aria-disabled={!due.length}
          onClick={(e) => !due.length && e.preventDefault()} style={!due.length ? { opacity: 0.5 } : undefined}>
          {due.length ? `${due.length} Karten lernen` : 'Nichts fällig'}
        </Link>
        <label className="search">
          <Search />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="In diesem Deck suchen" />
        </label>
      </div>
      <div className="list">
        {shown.slice(0, 300).map((c) => <CardRow key={c.id} c={c} s={s} now={now} />)}
        {shown.length === 0 && <div className="empty">{deck === 'mistakes' ? 'Noch keine Fehler gesammelt – ' + course().text.noMistakes : 'Keine Karten.'}</div>}
      </div>
    </div>
  )
}

function AddCard({ onClose }: { onClose: () => void }) {
  const [deck, setDeck] = useState<'vocab' | 'phrase'>('vocab')
  const [fr, setFr] = useState('')
  const [de, setDe] = useState('')
  const [note, setNote] = useState('')
  const [py, setPy] = useState('')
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
        <div className="field"><label>{course().name}</label><input autoFocus lang={course().id} value={fr} onChange={(e) => setFr(e.target.value)} placeholder={course().text.sampleCard[0]} /></div>
        {course().reading && (
          <div className="field"><label>Pinyin (optional)</label><input lang="zh-Latn" value={py} onChange={(e) => setPy(e.target.value)} placeholder="miànbāo diàn oder mian4bao1 dian4" autoCapitalize="off" autoCorrect="off" spellCheck={false} /></div>
        )}
        <div className="field"><label>Deutsch</label><input value={de} onChange={(e) => setDe(e.target.value)} placeholder={course().text.sampleCard[1]} /></div>
        <div className="field"><label>Notiz (optional)</label><input value={note} onChange={(e) => setNote(e.target.value)} placeholder="z. B. Merkhilfe" onKeyDown={(e) => e.key === 'Enter' && save()} /></div>
        <p className="small muted" style={{ margin: 0 }}>Wird in beide Richtungen abgefragt: DE → {course().code} und {course().code} → DE.</p>
        <button className="btn primary" disabled={!ok} onClick={save}>Karte anlegen</button>
      </div>
    </div>
  )
}

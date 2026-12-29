import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { course } from '../course'
import { formsOf, pronounFor } from '../data/verbs'
import { lessonById, lessonNo } from '../data/lessons'
import type { CardDef, DeckId } from '../data/types'
import { check, shuffle, type Verdict } from '../lib/check'
import { comesBack, sessionProgress } from '../lib/session'
import { previewLabel, type Rating } from '../lib/srs'
import { dueCards, getState, isGap, rateCard, useAppState } from '../store'
import { Check, Eye, EyeOff } from '../components/Icons'
import Reward from '../components/Reward'
import { Ruby, SessionHeader, SpeakButton, TypeInput, TypedResult } from '../components/ui'
import { Play } from '../components/Icons'
import { speak } from '../lib/speech'

const kindLabels = (): Record<CardDef['kind'], [string, string]> => ({
  'de-fr': [`DE → ${course().code}`, 'Deutsch'],
  'fr-de': [`${course().code} → DE`, course().ownName],
  conj: ['', ''],
  'num-read': ['Zahl → Wort', 'Zahl'],
  'num-listen': ['Hören → Zahl', 'Hören'],
})
const DECK_LABEL: Record<DeckId, string> = { vocab: 'Vokabel', phrase: 'Phrase', conj: 'Konjugation', numbers: 'Zahl', mistakes: 'Aus Fehlern' }

export default function Review() {
  const [params] = useSearchParams()
  const deck = (params.get('deck') as DeckId | null) ?? undefined
  const nav = useNavigate()
  const state = useAppState()
  // queue is fixed and shuffled at session start (due and new cards mixed); relearning cards are appended
  const [queue, setQueue] = useState<CardDef[]>(() => shuffle(dueCards(getState(), deck)))
  const [pos, setPos] = useState(0)
  const [total] = useState(queue.length)
  const [forceMode, setForceMode] = useState<'type' | 'reveal' | null>(null)

  const card = queue[pos]

  if (!card) {
    return (
      <div className="screen">
        <SessionHeader done={1} total={1} label={`${queue.length}/${queue.length}`} onClose={() => nav('/')} />
        <div className="empty milestone" style={{ flex: 1, justifyContent: 'center' }}>
          {total ? <Reward /> : <div className="dot done" style={{ width: 64, height: 64 }}><Check size={30} /></div>}
          <h2 className="display" style={{ color: 'var(--ink)' }}>{total ? course().text.reviewDone : course().text.reviewEmpty}</h2>
          <p style={{ margin: 0, fontSize: 16 }}>
            {total ? `${total} ${total === 1 ? 'Karte' : 'Karten'} wiederholt.` : 'Gerade sind keine Karten fällig.'}
          </p>
          <Link to="/" className="btn primary" style={{ maxWidth: 280 }}>Zur Übersicht</Link>
        </div>
      </div>
    )
  }

  const srs = state.srs[card.id]
  const mode =
    forceMode ??
    (state.settings.mode === 'mix'
      // words from tap-only lessons do not have to be typed yet
      ? card.kind === 'fr-de' || (card.lesson && lessonById(card.lesson)?.tap) ? 'reveal' : 'type'
      : state.settings.mode)

  const onRate = (r: Rating) => {
    rateCard(card.id, r)
    const next = getState().srs[card.id]
    // learning card due again within the session → append
    if (comesBack(next)) setQueue((q) => [...q, card])
    setPos((p) => p + 1)
    setForceMode(null)
  }

  return (
    <div className="screen">
      <SessionHeader {...sessionProgress(pos, queue.length)} onClose={() => nav(-1)} />
      <CardView
        key={`${card.id}:${pos}`}
        card={card}
        mode={mode}
        srs={srs}
        again={queue.slice(0, pos).some((c) => c.id === card.id)}
        onRate={onRate}
        onToggleMode={() => setForceMode(mode === 'type' ? 'reveal' : 'type')}
      />
    </div>
  )
}

function CardView({ card, mode, srs, again, onRate, onToggleMode }: {
  card: CardDef
  mode: 'type' | 'reveal'
  srs: ReturnType<typeof getState>['srs'][string]
  /** already seen in this session */
  again: boolean
  onRate: (r: Rating) => void
  onToggleMode: () => void
}) {
  const [typed, setTyped] = useState('')
  const [result, setResult] = useState<{ verdict: Verdict; best: string } | null>(null)
  const [revealed, setRevealed] = useState(false)
  const [peeked, setPeeked] = useState(false)
  const lesson = card.lesson ? lessonById(card.lesson) : undefined

  const submit = () => {
    const r = check(typed, card.answers)
    setResult(r)
    setRevealed(true)
    if (card.speak && card.kind !== 'fr-de') speak(card.speak)
  }
  const reveal = () => {
    setRevealed(true)
    setPeeked(true)
    if (card.speak && card.kind !== 'fr-de' && card.kind !== 'num-listen') speak(card.speak)
  }
  const suggest: Rating | null = result
    ? result.verdict === 'correct' && !peeked ? 'good' : result.verdict === 'wrong' ? 'again' : 'hard'
    : null

  const [kindLabel, sideLabel] = card.casual ? ['Korrekt → locker', 'Sag es locker'] : kindLabels()[card.kind]
  const typing = mode === 'type' && !revealed
  const highlight = suggest ?? 'good'

  return (
    <>
      <div className={typing ? 'card open' : 'card'}>
        <div className="card-top">
          <span className="tag"><b>{DECK_LABEL[card.deck]}</b>{[kindLabel, (typing || !kindLabel) && mode === 'type' && 'Tippen'].filter(Boolean).join(' · ')}</span>
          <span className="card-from">
            {again && 'Nochmal dran · '}{card.conj ? course().tenses[card.conj.tense] : lesson ? `Lektion ${lessonNo(lesson)} · ${lesson.title}` : card.custom && card.deck !== 'mistakes' ? 'Eigene Karte' : ''}
          </span>
        </div>

        <Front card={card} sideLabel={sideLabel} dim={revealed && card.kind !== 'conj' && card.kind !== 'num-listen'} />

        {typing && (
          <div className="type-area">
            <TypeInput
              value={typed}
              onChange={setTyped}
              onSubmit={() => (typed.trim() ? submit() : undefined)}
              numeric={card.kind === 'num-listen'}
              placeholder={card.kind === 'conj' ? 'Form tippen …' : card.kind === 'num-listen' ? 'Zahl tippen …' : 'Antwort tippen …'}
              actions={
                <div style={{ display: 'flex', gap: 10 }}>
                  <button className="btn soft sm" style={{ flex: 1.2, gap: 6 }} onClick={reveal}><Eye size={18} /> Lösung zeigen</button>
                  <button className="btn primary sm" style={{ flex: 1 }} disabled={!typed.trim()} onClick={submit}>Prüfen</button>
                </div>
              }
            />
          </div>
        )}

        {revealed && (
          <>
            <div className="divider" />
            {result && (
              <div style={{ marginBottom: 18 }}>
                <TypedResult typed={typed} solution={result.best} verdict={result.verdict} />
              </div>
            )}
            <Back card={card} />
            {!result && (
              <button className="link-btn" style={{ marginTop: 16 }} aria-label="Lösung verbergen" onClick={() => setRevealed(false)}><EyeOff size={20} /> Verbergen</button>
            )}
          </>
        )}
      </div>

      {revealed ? (
        <div className="rating">
          {(['again', 'hard', 'good', 'easy'] as Rating[]).map((r) => (
            <button key={r} className={`r-${r} ${highlight === r ? 'on' : ''}`} onClick={() => onRate(r)}>
              {{ again: 'Nochmal', hard: 'Schwer', good: 'Gut', easy: 'Leicht' }[r]}
              <span>{previewLabel(srs, r)}</span>
            </button>
          ))}
        </div>
      ) : (
        <div className="bottom">
          {mode !== 'type' && <button className="btn primary" onClick={reveal}><Eye /> Lösung zeigen</button>}
          <button className="link-btn" onClick={onToggleMode} style={{ paddingTop: 0 }}>
            {mode === 'type' ? 'Lieber aufdecken' : 'Lieber selbst tippen'}
          </button>
        </div>
      )}
    </>
  )
}

function Front({ card, sideLabel, dim }: { card: CardDef; sideLabel: string; dim: boolean }) {
  if (card.kind === 'conj' && card.conj) {
    return (
      <div className="card-prompt">
        <div className="eyebrow">{card.conj.verb} · {card.conj.meaning}</div>
        <div className="q">{card.prompt}</div>
      </div>
    )
  }
  if (card.kind === 'num-listen') {
    return (
      <div className="card-prompt" style={{ alignItems: 'flex-start' }}>
        <div className="eyebrow">Welche Zahl hörst du?</div>
        <button className="play" onClick={() => speak(card.speak!)} aria-label="Abspielen" ref={(el) => { if (el && !el.dataset.p) { el.dataset.p = '1'; setTimeout(() => speak(card.speak!), 250) } }}>
          <Play />
        </button>
      </div>
    )
  }
  const isFr = card.kind === 'fr-de'
  return (
    <div className="card-prompt">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div className="eyebrow" style={{ color: isFr ? 'var(--blue)' : undefined }}>{sideLabel}</div>
        {isFr && card.speak && <SpeakButton text={card.speak} auto />}
      </div>
      <div className={`q ${dim ? 'small' : ''}`} style={card.kind === 'num-read' && !dim ? { fontSize: 64, lineHeight: '64px' } : undefined}>
        {card.reading ? card.prompt : <Ruby text={card.prompt} />}
      </div>
      {isFr && card.reading && <div className="reading">{card.reading}</div>}
      {!dim && card.kind === 'de-fr' && /^(der|die|das|ein|eine) /.test(card.prompt) && course().article.test(card.answers[0]) && card.answers[0].split(' ').length <= 3 && (
        <div className="hint">mit Artikel schreiben</div>
      )}
      {isGap(card) && (card.hint || card.note) && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
          {card.hint && <span className="tag"><b>{card.hint}</b></span>}
          {card.note && <span className="muted" style={{ fontSize: 14 }}>{card.note}</span>}
        </div>
      )}
    </div>
  )
}

function Back({ card }: { card: CardDef }) {
  if (card.kind === 'conj' && card.conj) {
    const forms = formsOf(card.conj.verb, card.conj.tense)
    return (
      <div className="answer">
        <div className="conj">
          {forms.map((f, i) => (
            <div key={i} className={i === card.conj!.person ? 'hl' : ''}>
              <span>{pronounFor(i, f) === "j'" ? "j'" : course().persons[i]}</span>
              <span>{f}</span>
            </div>
          ))}
        </div>
        {card.note && <div className="note"><span>{card.note}</span></div>}
      </div>
    )
  }
  const isFrAnswer = card.kind === 'de-fr' || card.kind === 'num-read'
  // the reading (pinyin) is accepted too, but it is already shown under the answer
  const also = card.answers.slice(1).filter((a) => a !== card.reading)
  return (
    <div className="answer">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div className="eyebrow" style={{ color: isFrAnswer ? 'var(--blue)' : undefined }}>
          {card.kind === 'num-listen' ? 'Zahl' : isFrAnswer ? course().ownName : 'Deutsch'}
        </div>
        {card.speak && isFrAnswer && <SpeakButton text={card.speak} />}
      </div>
      <div className="a" style={card.kind === 'num-listen' ? { fontSize: 56, lineHeight: '56px' } : undefined}>{card.reading ? card.answers[0] : <Ruby text={card.answers[0]} />}</div>
      {isFrAnswer && card.reading && <div className="reading">{card.reading}</div>}
      {card.kind === 'num-listen' && <div className="muted">{card.speak}</div>}
      {also.length > 0 && card.kind !== 'num-read' && (
        <div className="small muted">Auch richtig: {also.slice(0, 2).join(' · ')}</div>
      )}
      {card.note && !isGap(card) && <div className="note"><span><Ruby text={card.note} /></span></div>}
    </div>
  )
}

import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { course } from '../course'
import { maturity } from '../lib/srs'
import { canSpeak, courseVoices, speak } from '../lib/speech'
import { activeCards, currentStreak, dayKey, exportData, importData, resetAll, setVoice, updateSettings, useAppState, voiceOf, type CardMode } from '../store'
import { PageHead } from '../components/ui'
import Account from '../components/Account'
import { useSync } from '../sync'

export default function Progress() {
  const s = useAppState()
  const { lessons: LESSONS, code, text } = course()
  const sync = useSync()
  const cards = useMemo(() => activeCards(s), [s])
  const mature = cards.filter((c) => maturity(s.srs[c.id]) === 'mature' && s.srs[c.id].reps > 0).length
  const today = s.days[dayKey()]
  const done = LESSONS.filter((l) => s.lessons[l.id]?.done).length
  const fileRef = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')
  const [voices, setVoices] = useState(() => courseVoices())
  useEffect(() => {
    if (!canSpeak()) return
    const upd = () => setVoices(courseVoices())
    speechSynthesis.addEventListener('voiceschanged', upd)
    const t = setTimeout(upd, 400)
    return () => {
      speechSynthesis.removeEventListener('voiceschanged', upd)
      clearTimeout(t)
    }
  }, [])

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

  const download = () => {
    const blob = new Blob([exportData()], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `frangipan-${dayKey()}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }
  const upload = async (f: File) => {
    try {
      importData(await f.text())
      setMsg('Sicherung geladen.')
    } catch (e) {
      setMsg(`Fehler: ${(e as Error).message}`)
    }
  }

  return (
    <div className="screen with-tabs">
      <PageHead eyebrow="Dein Fortschritt" title={text.progress} sub={`${done} von ${LESSONS.length} Lektionen · ${cards.length} Karten`} />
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

      <div className="section">
        <div className="eyebrow">Einstellungen</div>
        <div>
          <div className="setting">
            <span>Karten abfragen</span>
            <div className="seg">
              {([['mix', 'Gemischt'], ['type', 'Tippen'], ['reveal', 'Aufdecken']] as [CardMode, string][]).map(([m, l]) => (
                <button key={m} className={s.settings.mode === m ? 'on' : ''} onClick={() => updateSettings({ mode: m })}>{l}</button>
              ))}
            </div>
          </div>
          <div className="small muted" style={{ padding: '8px 0 4px', lineHeight: '18px' }}>
            Gemischt: DE → {code}, Konjugation und Zahlen tippst du, {code} → DE deckst du auf.
          </div>
          <div className="setting">
            <span>Neue Karten pro Tag</span>
            <div className="seg">
              {[10, 20, 40].map((n) => (
                <button key={n} className={s.settings.newPerDay === n ? 'on' : ''} onClick={() => updateSettings({ newPerDay: n })}>{n}</button>
              ))}
            </div>
          </div>
          <div className="setting">
            <span>Audio langsamer</span>
            <div className="seg">
              <button className={!s.settings.slowAudio ? 'on' : ''} onClick={() => updateSettings({ slowAudio: false })}>Normal</button>
              <button className={s.settings.slowAudio ? 'on' : ''} onClick={() => { updateSettings({ slowAudio: true }); speak(text.voiceTest, { slow: true }) }}>Langsam</button>
            </div>
          </div>
          <div className="setting">
            <span>Stimme</span>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', minWidth: 0 }}>
              <select
                className="select"
                value={voiceOf(s) ?? ''}
                onChange={(e) => {
                  setVoice(e.target.value || null)
                  speak(text.voiceHello)
                }}
              >
                <option value="">Automatisch{voices[0] ? ` (${voices[0].name})` : ''}</option>
                {voices.map((v) => <option key={v.name} value={v.name}>{v.name}</option>)}
              </select>
              <button className="btn soft sm" style={{ width: 'auto', padding: '8px 12px' }} onClick={() => speak(text.voiceTest)}>Test</button>
            </div>
          </div>
          {!canSpeak() && <div className="small" style={{ color: 'var(--red)', paddingTop: 8 }}>Dein Browser unterstützt keine Sprachausgabe.</div>}
        </div>
      </div>

      <Account />

      <div className="section" style={{ paddingBottom: 24 }}>
        <div className="eyebrow">Daten</div>
        <p className="small muted" style={{ margin: 0, lineHeight: '18px' }}>
          {sync.user
            ? 'Dein Fortschritt wird in deinem Konto gespeichert. Zusätzlich kannst du eine Datei sichern.'
            : 'Dein Fortschritt wird nur in diesem Browser gespeichert. Mach ab und zu eine Sicherung.'}
        </p>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn soft sm" onClick={download}>Sichern</button>
          <button className="btn soft sm" onClick={() => fileRef.current?.click()}>Laden</button>
          <input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
        </div>
        {msg && <div className="small" style={{ color: 'var(--blue)' }}>{msg}</div>}
        <button className="link-btn" style={{ color: 'var(--red)' }} onClick={() => confirm('Wirklich alles zurücksetzen? Das kann nicht rückgängig gemacht werden.') && resetAll()}>
          Fortschritt zurücksetzen
        </button>
        <Link to="/design" className="link-btn">Design-Sheet</Link>
      </div>
    </div>
  )
}

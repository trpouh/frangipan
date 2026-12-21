import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { course } from '../course'
import { hasVerbs } from '../data/cards'
import { canSpeak, courseVoices, speak } from '../lib/speech'
import { dayKey, exportData, importData, resetAll, setVoice, updateSettings, useAppState, voiceOf, type CardMode } from '../store'
import Account from '../components/Account'
import { Back } from '../components/Icons'
import LangPicker from '../components/LangPicker'
import { useSync } from '../sync'

const MODES: [CardMode, string][] = [['mix', 'Gemischt'], ['type', 'Tippen'], ['reveal', 'Aufdecken']]

export default function Settings() {
  const s = useAppState()
  const { code, text } = course()
  const sync = useSync()
  const nav = useNavigate()
  const { key } = useLocation()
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
    <div className="screen">
      <div className="session-head">
        {/* opened directly by URL: there is nothing to go back to */}
        <button onClick={() => (key === 'default' ? nav('/') : nav(-1))} aria-label="Zurück" style={{ display: 'flex' }}><Back /></button>
      </div>
      <div className="page-head" style={{ paddingTop: 20, paddingBottom: 0 }}>
        <h1 className="display">Einstellungen</h1>
      </div>

      <div className="section" style={{ gap: 4 }}>
        <div className="eyebrow">Lernen</div>
        <div className="setting"><span>Sprache</span><LangPicker /></div>
        <div className="setting">
          <span>Abfragen</span>
          <div className="seg">
            {MODES.map(([m, l]) => (
              <button key={m} className={s.settings.mode === m ? 'on' : ''} onClick={() => updateSettings({ mode: m })}>{l}</button>
            ))}
          </div>
        </div>
        {s.settings.mode === 'mix' && (
          <div className="small muted" style={{ padding: '8px 0 4px', lineHeight: '18px' }}>
            DE → {code}{hasVerbs() ? ', Konjugation' : ''} und Zahlen tippst du, {code} → DE deckst du auf.
          </div>
        )}
        <div className="setting">
          <span>Neue Karten pro Tag</span>
          <div className="seg">
            {[10, 20, 40].map((n) => (
              <button key={n} className={s.settings.newPerDay === n ? 'on' : ''} onClick={() => updateSettings({ newPerDay: n })}>{n}</button>
            ))}
          </div>
        </div>
        <div className="setting">
          <span>Zahlen wiederholen</span>
          <div className="seg">
            <button className={!s.settings.numbers ? 'on' : ''} onClick={() => updateSettings({ numbers: false })}>Aus</button>
            <button className={s.settings.numbers ? 'on' : ''} onClick={() => updateSettings({ numbers: true })}>An</button>
          </div>
        </div>
      </div>

      <div className="section" style={{ gap: 4 }}>
        <div className="eyebrow">Aussprache</div>
        <div className="setting">
          <span>Tempo</span>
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
              aria-label="Stimme"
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

      <Account />

      <div className="section" style={{ paddingBottom: 'calc(24px + env(safe-area-inset-bottom))' }}>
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

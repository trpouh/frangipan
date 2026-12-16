import { useState } from 'react'
import { COURSES, LANGS, setLang } from '../course'
import type { LangId } from '../data/types'
import { Arrow } from '../components/Icons'
import { LangOption } from '../components/LangPicker'
import { openLogin } from '../components/LoginSheet'
import { useSync } from '../sync'

/** First visit: choose a language. */
export default function Start() {
  const [lang, pick] = useState<LangId>('fr')
  const { status, user } = useSync()
  return (
    <div className="screen">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20, padding: '36px 24px 32px' }}>
        <img src="/mandel-icon.svg" width={72} height={72} alt="" />
        <h1 className="display" id="start-title">Was möchtest<br />du <em>lernen?</em></h1>
      </div>
      <div className="pad" role="radiogroup" aria-labelledby="start-title" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {LANGS.map((l) => <LangOption key={l} big lang={l} sub={COURSES[l].text.tagline} on={l === lang} onClick={() => pick(l)} />)}
        <p className="muted" style={{ margin: '4px 0 0', fontSize: 14, lineHeight: '20px' }}>
          Du kannst jederzeit wechseln. Jede Sprache behält ihren eigenen Fortschritt.
        </p>
      </div>
      <div className="bottom" style={{ paddingTop: 28, gap: 10 }}>
        <button className="btn primary" onClick={() => setLang(lang)}>Weiter mit {COURSES[lang].name} <Arrow color="#fff" /></button>
        {status !== 'off' && !user && (
          <button className="link-btn" style={{ fontSize: 15, fontWeight: 400 }} onClick={openLogin}>
            Schon ein Konto? <b style={{ fontWeight: 600, color: 'var(--blue)' }}>Anmelden</b>
          </button>
        )}
      </div>
    </div>
  )
}

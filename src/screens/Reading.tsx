import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { course } from '../course'
import { Back, Close } from '../components/Icons'
import { PageHead, SpeakButton } from '../components/ui'

/** Feed of short texts: tapping a word shows its translation at the bottom. */
export default function Reading() {
  const { texts, id } = course()
  const nav = useNavigate()
  const [sel, setSel] = useState<{ story: number; part: number } | null>(null)
  if (!texts.length) return <Navigate to="/" replace />
  const word = sel && texts[sel.story].parts[sel.part]

  return (
    <div className="screen">
      <div className="session-head" style={{ paddingTop: 16 }}>
        <button onClick={() => nav('/')} aria-label="Zurück" style={{ display: 'flex' }}><Back /></button>
      </div>
      <PageHead
        eyebrow="Lesen"
        title="Kurze Texte"
        sub="Tippe auf ein Wort, um die Übersetzung zu sehen."
      />
      <div className="stories">
        {texts.map((s, si) => (
          <article className="story" key={s.title}>
            <div className="story-head">
              <div>
                <div className="eyebrow blue">{s.topic}</div>
                <h2 className="title" lang={id}>{s.title}</h2>
              </div>
              <SpeakButton text={s.text} />
            </div>
            <p lang={id}>
              {s.parts.map((p, pi) => {
                if (!p.de) return p.t
                const on = sel?.story === si && sel.part === pi
                return (
                  <button key={pi} className={on ? 'tap on' : 'tap'} aria-pressed={on} onClick={() => setSel(on ? null : { story: si, part: pi })}>{p.t}</button>
                )
              })}
            </p>
          </article>
        ))}
      </div>
      <div role="status">
        {word && (
          <div className="word-bar">
            <SpeakButton text={word.t} />
            <div className="grow">
              <div className="fr" lang={id}>{word.t}</div>
              <div className="de">{word.de}</div>
            </div>
            <button aria-label="Schließen" onClick={() => setSel(null)} style={{ display: 'flex', padding: 8 }}><Close /></button>
          </div>
        )}
      </div>
    </div>
  )
}

import { useMemo, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { course } from '../course'
import AddCard from '../components/AddCard'
import AddConj from '../components/AddConj'
import { Back, Check, Close, Plus } from '../components/Icons'
import { PageHead, Ruby, SpeakButton } from '../components/ui'
import type { Story, StorySource } from '../data/types'
import { normalize } from '../lib/check'
import { picked, tapWord, type Selection } from '../lib/selection'
import { activeCards, useAppState } from '../store'

const LICENSE_URL: Record<StorySource['license'], string> = {
  'CC BY 3.0': 'https://creativecommons.org/licenses/by/3.0/',
  'CC BY 4.0': 'https://creativecommons.org/licenses/by/4.0/',
}

/** Feed of short texts: tapped words show their translation at the bottom and can become cards. */
export default function Reading() {
  const { texts, id, reading } = course()
  const nav = useNavigate()
  const s = useAppState()
  const [sel, setSel] = useState<Selection | null>(null)
  const [sheet, setSheet] = useState<'card' | 'conj' | null>(null)
  const known = useMemo(() => new Set(activeCards(s).filter((c) => c.kind === 'fr-de').map((c) => bare(c.prompt))), [s])
  if (!texts.length) return <Navigate to="/" replace />
  const parts = sel ? texts[sel.story].parts : []
  const pick = sel && picked(parts, sel)
  const verb = pick?.verbs[0] && course().verbs[pick.verbs[0].key].inf

  return (
    <div className="screen">
      <div className="session-head" style={{ paddingTop: 16 }}>
        <button onClick={() => nav('/')} aria-label="Zurück" style={{ display: 'flex' }}><Back /></button>
      </div>
      <PageHead eyebrow="Lesen" title="Kurze Texte" sub="Tippe auf ein Wort. Mit dem Wort daneben wird daraus eine Phrase." />
      <div className="stories">
        {texts.map((story, si) => (
          <article className="story" key={story.title}>
            <div className="story-head">
              <div>
                <div className="row-top"><span className="level">{story.level}</span><span className="eyebrow blue">{story.topic}</span></div>
                <h2 className="title" lang={id}><Ruby text={story.title} /></h2>
              </div>
              <SpeakButton text={story.text} />
            </div>
            <StoryText story={story} ruby={reading} sel={sel?.story === si ? sel : null} onTap={(i) => setSel(tapWord(story.parts, sel, si, i))} />
            {story.source && <Source s={story.source} />}
          </article>
        ))}
      </div>
      <div role="status">
        {pick && (
          <div className="word-bar">
            <div className="top">
              <SpeakButton text={pick.text} />
              <div className="grow">
                <div className="fr" lang={id}>{pick.text}</div>
                {pick.py && <div className="small muted">{pick.py}</div>}
                <div className="de">{pick.meaning}{verb && !pick.phrase && normalize(verb) !== normalize(pick.text) && <span className="muted"> · von {verb}</span>}</div>
              </div>
              <button aria-label="Schließen" onClick={() => setSel(null)} style={{ display: 'flex', padding: 8 }}><Close /></button>
            </div>
            <div className="actions">
              {known.has(bare(pick.text))
                ? <span className="have"><Check color="var(--ink)" /> In deinen Karten</span>
                : <button className="btn sm primary" onClick={() => setSheet('card')}><Plus size={16} /> Als Karte</button>}
              {verb && <button className="btn sm white" onClick={() => setSheet('conj')}>Konjugieren</button>}
            </div>
          </div>
        )}
      </div>
      {pick && sheet === 'card' && <AddCard draft={{ deck: pick.phrase ? 'phrase' : 'vocab', fr: pick.text, de: pick.de, py: pick.py }} onClose={() => setSheet(null)} />}
      {pick && sheet === 'conj' && <AddConj verbs={pick.verbs} parts={parts} onClose={() => setSheet(null)} />}
    </div>
  )
}

/** « la pomme » is the card for « pomme », too */
const bare = (t: string) => normalize(t.replace(course().article, ''))

/** French puts spaces inside « » and before ? ! : – they must not break the line there */
const glue = (t: string) => t.replace(/« /g, '«\u00a0').replace(/ (?=[»?!:;])/g, '\u00a0')

function StoryText({ story, ruby, sel, onTap }: { story: Story; ruby: boolean; sel: Selection | null; onTap: (i: number) => void }) {
  return (
    <p lang={course().id} className={ruby ? 'ruby' : undefined}>
      {story.parts.map((p, i) => {
        const on = !!sel && i >= sel.from && i <= sel.to
        const cls = on ? ` on${i === sel.from ? ' first' : ''}${i === sel.to ? ' last' : ''}` : ''
        if (!p.de) return on ? <span key={i} className={cls.trim()}>{glue(p.t)}</span> : glue(p.t)
        // not a <button>: those cannot break across lines, and punctuation would wrap away from them
        return (
          <span key={i} role="button" tabIndex={0} className={`tap${cls}`} aria-pressed={on} onClick={() => onTap(i)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' && e.key !== ' ') return
              e.preventDefault()
              onTap(i)
            }}>
            {p.py ? <ruby>{p.t}<rt>{p.py}</rt></ruby> : p.t}
          </span>
        )
      })}
    </p>
  )
}

function Source({ s }: { s: StorySource }) {
  return (
    <div className="source">
      Nach „{s.title}“ von {s.by}, übersetzt von {s.transl} · <a href={s.url} target="_blank" rel="noreferrer">African Storybook</a> · <a href={LICENSE_URL[s.license]} target="_blank" rel="noreferrer">{s.license}</a> · bearbeitet
    </div>
  )
}

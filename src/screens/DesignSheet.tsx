import { useEffect, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlmondIcon, AlmondRow, useBurst } from '../components/Almond'
import { Arrow, Back, Bolt, Eye, Gaps, Hash, Headphones, Shuffle, Translate, VerbIcon } from '../components/Icons'
import { LessonReward } from '../components/LessonDone'
import Reward from '../components/Reward'
import { PageHead } from '../components/ui'
import { course } from '../course'
import type { RewardKind } from '../lib/rewards'

const REWARD_NAMES: [RewardKind, string][] = [['crack', 'Mandel'], ['blender', 'Mixer'], ['croissant', 'Croissant'], ['tree', 'Mandelbaum']]

/** Living style guide: every swatch reads the real CSS variable, so it can never be out of date. */
const COLORS: { group: string; note: string; items: [token: string, name: string, use: string][] }[] = [
  { group: 'Aus dem Icon', note: 'Diese fünf Töne stehen genau so in mandel-icon.svg.', items: [
    ['--blue', 'Blau', 'Hintergrund des Icons · Knöpfe, Links, Fortschritt'],
    ['--blue-dark', 'Schattenblau', 'Schatten unter der Mandel · gedrückte Knöpfe'],
    ['--almond', 'Mandel', 'Vorderseite · Akzent, Serie, „fällig“'],
    ['--almond-mid', 'Mandel mittel', 'Seite · gedrückter Akzent'],
    ['--almond-deep', 'Mandel dunkel', 'Schattenseite · Rahmen bei „fast richtig“'],
  ] },
  { group: 'Abgeleitet', note: 'Hellere Stufen der Icon-Farben.', items: [
    ['--blue-soft', 'Blau weich', 'Lernphase, Audiowelle'],
    ['--blue-tint', 'Blau zart', 'Gedrückte Tasten'],
    ['--almond-tint', 'Mandel zart', 'Merksätze und „Wusstest du?“'],
  ] },
  { group: 'Neutral', note: 'Grautöne mit einem Hauch Blau.', items: [
    ['--ink', 'Tinte', 'Text und Überschriften'],
    ['--muted', 'Gedämpft', 'Nebentext'],
    ['--faint', 'Blass', 'Inaktiv, gesperrt'],
    ['--line', 'Linie', 'Trennlinien und Rahmen'],
    ['--tile', 'Kachel', 'Flächen'],
    ['--white', 'Weiß', 'Hintergrund'],
  ] },
  { group: 'Rückmeldung', note: 'Nur für richtig und falsch, nie als Deko.', items: [
    ['--green', 'Richtig', 'Erledigt, „Leicht“'],
    ['--green-tint', 'Richtig zart', 'Fläche bei richtiger Antwort'],
    ['--red', 'Falsch', 'Fehler, „Nochmal“'],
    ['--red-tint', 'Falsch zart', 'Fläche bei falscher Antwort'],
  ] },
]

function Block({ title, children }: { title: string; children: ReactNode }) {
  return <div className="section"><div className="eyebrow ink">{title}</div>{children}</div>
}

export default function DesignSheet() {
  const nav = useNavigate()
  const [hex, setHex] = useState<Record<string, string>>({})
  const [reward, setReward] = useState<{ run: number; kind: RewardKind }>({ run: 0, kind: 'croissant' })
  const [row, setRow] = useState(0)
  const [lesson, setLesson] = useState({ run: 0, score: 60 })
  const { burst, layer } = useBurst()
  useEffect(() => {
    const css = getComputedStyle(document.documentElement)
    setHex(Object.fromEntries(COLORS.flatMap((g) => g.items.map(([t]) => [t, css.getPropertyValue(t).trim().toUpperCase()]))))
  }, [])
  return (
    <div className="screen" style={{ paddingBottom: 48 }}>
      <div className="session-head" style={{ paddingTop: 16 }}>
        <button onClick={() => nav('/einstellungen')} aria-label="Zurück" style={{ display: 'flex' }}><Back /></button>
      </div>
      <PageHead eyebrow="Frangipan" title="Design-Sheet" sub="Alles leitet sich aus der Mandel im Icon ab." />
      <div className="pad"><img src="/mandel-icon.svg" alt="App-Icon: Mandel auf blauem Grund" width={112} height={112} /></div>

      {COLORS.map((g) => (
        <Block key={g.group} title={g.group}>
          <p className="small muted" style={{ margin: '-6px 0 0' }}>{g.note}</p>
          {g.items.map(([t, name, use]) => (
            <div key={t} className="swatch">
              <i style={{ background: `var(${t})` }} />
              <div className="grow"><b>{name}</b><span>{use}</span></div>
              <code>{hex[t]}</code>
            </div>
          ))}
        </Block>
      ))}

      <Block title="Schrift">
        <div className="display">Bonjour, <em>ça va ?</em></div>
        <div className="small muted">Fraunces 700, 40 px – Seitentitel, kursiv für Akzente</div>
        <div className="title">Was hast du gehört?</div>
        <div className="small muted">Fraunces 700, 26 px – Aufgaben und Französisch</div>
        <div style={{ fontSize: 16 }}>Ich hätte gern einen Kaffee, bitte.</div>
        <div className="small muted">Inter 400–700, 13–16 px – Deutsch, Knöpfe, Hinweise</div>
        <div className="eyebrow blue">Vervollständigen</div>
        <div className="small muted">Inter 600, 12 px, gesperrt – Bereichstitel</div>
      </Block>

      <Block title="Knöpfe">
        <button className="btn primary">Prüfen</button>
        <button className="btn soft"><Eye /> Lösung zeigen</button>
        <div style={{ padding: 16, borderRadius: 20, background: 'var(--blue)' }}><button className="btn almond">Wiederholen starten <Arrow /></button></div>
        <div style={{ display: 'flex', gap: 10 }}><button className="btn green">Weiter</button><button className="btn red">Weiter</button></div>
      </Block>

      <Block title="Bausteine">
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <span className="streak"><Bolt /> 23 Tage</span><div className="due">24</div><div className="due zero">–</div><div className="due red">4</div>
        </div>
        <div className="note"><b>Merksatz</b><span>voudrais = höflicher als « je veux ».</span></div>
        <div className="conj"><div className="hl"><span>nous</span><span>prenons</span></div></div>
        <div className="typed ok"><span>prenons</span><span className="lbl">Richtig</span></div>
        <div className="typed near"><span>eleve</span><span className="lbl">Akzent fehlt</span></div>
        <div className="typed bad"><span>pren<span className="diff-del">n</span>ons</span><span className="lbl">Deine Eingabe</span></div>
      </Block>

      <Block title="Symbole">
        <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', alignItems: 'center' }}>
          <AlmondIcon size={30} /><Shuffle /><Headphones /><Translate /><Gaps /><VerbIcon /><Hash /><Eye color="var(--blue)" />
        </div>
      </Block>

      <Block title="Belohnung">
        <p className="small muted" style={{ margin: '-6px 0 0' }}>Für jede geschaffte Lektion, Wiederholung und Übungsrunde, zufällig im Wechsel. Nie zweimal dieselbe hintereinander.</p>
        <div className="empty milestone" style={{ padding: '12px 0', minHeight: 250, justifyContent: 'center' }}><Reward key={reward.run} kind={reward.kind} /></div>
        <div className="chips" style={{ justifyContent: 'center' }}>
          {REWARD_NAMES.map(([kind, name]) => (
            <button key={kind} className={`filter ${reward.kind === kind ? 'on' : ''}`} onClick={() => setReward({ run: reward.run + 1, kind })}>{name}</button>
          ))}
        </div>
      </Block>

      <Block title="Lektion geschafft">
        <p className="small muted" style={{ margin: '-6px 0 0' }}>Eine Belohnung aus dem Wechsel, dazu Überschrift, Ergebnis und neue Karten. Ab 80 % regnet es Mandeln, bei 100 % noch mehr.</p>
        <div className="empty milestone" style={{ padding: '12px 0' }}>
          <LessonReward key={lesson.run} lesson={course().lessons[0]} score={lesson.score} cards={34} numbers={0} />
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn soft" onClick={() => setLesson({ run: lesson.run + 1, score: 60 })}>60 %</button>
          <button className="btn soft" onClick={() => setLesson({ run: lesson.run + 1, score: 85 })}>85 %</button>
          <button className="btn soft" onClick={() => setLesson({ run: lesson.run + 1, score: 100 })}>100 %</button>
        </div>
      </Block>

      <Block title="Serie und Runde">
        <p className="small muted" style={{ margin: '-6px 0 0' }}>3, 5, 10 … richtige Antworten am Stück.</p>
        <div style={{ display: 'flex' }}><span className="combo" style={{ margin: 0 }}><Bolt /> 5 am Stück</span></div>
        <button className="btn soft" onClick={(e) => burst(e.currentTarget, 16)}>Serie abspielen</button>
        <p className="small muted" style={{ margin: '12px 0 0' }}>Ende einer Übungsrunde: eine Mandel pro Aufgabe, gelöste in Farbe.</p>
        <AlmondRow key={row} good={row % 2 ? 8 : 5} total={8} />
        <button className="btn soft" onClick={() => setRow(row + 1)}>Nochmal fallen lassen</button>
      </Block>
      {layer}
    </div>
  )
}

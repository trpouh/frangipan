import { useEffect, useId, useRef, useState } from 'react'
import { nextReward, type RewardKind } from '../lib/rewards'
import { SCENES } from '../lib/scenes'
import { AlmondCrack, calm } from './Almond'

/** scenes are drawn in seconds of their own and played a little faster */
const SPEED = 1.15
/** ms until the big moment, e.g. to start the almond rain */
export const PEAK: Record<RewardKind, number> = { crack: 900, blender: 3800 / SPEED, croissant: 3600 / SPEED, tree: 3200 / SPEED }

/**
 * Animation for a milestone (lesson, review or practice round finished). Without `kind` a different one each time.
 * `power` (0–1) scales the burst of the cracking almond.
 */
export default function Reward({ kind, power = 1 }: { kind?: RewardKind; power?: number }) {
  const [picked] = useState(() => kind ?? nextReward())
  return picked === 'crack' ? <div className="pulse"><AlmondCrack power={power} /></div> : <ScenePlayer kind={picked} />
}

function ScenePlayer({ kind }: { kind: Exclude<RewardKind, 'crack'> }) {
  const ref = useRef<SVGSVGElement>(null)
  const id = useId()
  const [run, setRun] = useState(0)
  useEffect(() => {
    const svg = ref.current!
    const scene = SCENES[kind](svg, id)
    let frame = 0
    if (calm()) scene.draw(scene.len)
    else {
      let start = 0
      const step = (now: number) => {
        start ||= now
        const t = ((now - start) / 1000) * SPEED
        scene.draw(Math.min(t, scene.len))
        if (t < scene.len) frame = requestAnimationFrame(step)
      }
      scene.draw(0)
      frame = requestAnimationFrame(step)
    }
    return () => {
      cancelAnimationFrame(frame)
      svg.replaceChildren()
    }
  }, [kind, id, run])
  return (
    <button type="button" className="scene" aria-label="Animation nochmal abspielen" onClick={() => setRun(run + 1)}>
      <svg ref={ref} viewBox="20 48 300 302" aria-hidden="true" />
    </button>
  )
}

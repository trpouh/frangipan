import { shuffle } from './check'

export const REWARDS = ['crack', 'blender', 'croissant', 'tree'] as const
export type RewardKind = (typeof REWARDS)[number]

/** Like a shuffled pile of cards: every reward comes up once before any repeats, and never twice in a row. */
export function drawReward(pile: RewardKind[], last?: RewardKind): { kind: RewardKind; pile: RewardKind[] } {
  let p = pile.filter((k) => REWARDS.includes(k))
  if (!p.length) {
    p = shuffle([...REWARDS])
    if (p[0] === last) p.push(p.shift()!)
  }
  return { kind: p[0], pile: p.slice(1) }
}

const KEY = 'franigpan:rewards'
let mem: { pile: RewardKind[]; last?: RewardKind } = { pile: [] }

/** The reward for the milestone just reached; the pile survives closing the app. */
export function nextReward(): RewardKind {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    if (Array.isArray(s?.pile)) mem = s
  } catch {
    /* unreadable or no storage: carry on with what is in memory */
  }
  const { kind, pile } = drawReward(mem.pile, mem.last)
  mem = { pile, last: kind }
  try {
    localStorage.setItem(KEY, JSON.stringify(mem))
  } catch {
    /* ignore */
  }
  return kind
}

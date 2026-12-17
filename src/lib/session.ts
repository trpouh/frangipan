import type { SrsState } from './srs'

/** A learning card that is due again shortly is repeated within the same session. */
export const comesBack = (s: SrsState, now = Date.now()) => s.due - now < 20 * 60_000

/** Every answer counts; cards that come back make the session longer instead of holding the counter still. */
export const sessionProgress = (pos: number, queueLength: number) => ({
  done: pos,
  total: queueLength,
  label: `${pos + 1}/${queueLength}`,
})

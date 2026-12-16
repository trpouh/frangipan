// Correct answers in a row within the current session.
let combo = 0

export const resetCombo = () => { combo = 0 }
export const countAnswer = (ok: boolean) => { combo = ok ? combo + 1 : 0 }
/** the row including an answer that has just been solved but not counted yet */
export const comboWithCurrent = () => combo + 1
/** 3, 5, then every 5 */
export const isMilestone = (n: number) => n === 3 || (n > 0 && n % 5 === 0)

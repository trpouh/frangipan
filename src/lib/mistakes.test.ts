import { describe, expect, it } from 'vitest'
import { addMistake, getState, resetAll } from '../store'

describe('mistake cards', () => {
  it('keeps gap sentences of different verbs apart and keeps what they ask for', () => {
    resetAll()
    const a = addMistake({ kind: 'de-fr', prompt: 'Vous ___', answers: ['êtes'], hint: 'être · Présent', note: 'être – sein' })
    const b = addMistake({ kind: 'de-fr', prompt: 'Vous ___', answers: ['avez'], hint: 'avoir · Présent', note: 'avoir – haben' })
    expect(a).not.toBe(b)
    const card = getState().custom.find((c) => c.id === b)!
    expect(card.answers).toEqual(['avez'])
    expect(card.hint).toBe('avoir · Présent')
  })
})

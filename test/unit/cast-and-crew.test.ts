import { describe, expect, it } from 'vitest'
import { creditLines, type Credit } from '../../shared/utils/cast-and-crew'

const cast = (count: number): Credit[] =>
  Array.from({ length: count }, (_, i) => ({ role: 'cast', name: `Actor ${i + 1}` }))

describe('creditLines', () => {
  it('lists the roles in the order of the card, whatever order they come in', () => {
    const lines = creditLines([
      ...cast(2),
      { role: 'composer', name: 'C' },
      { role: 'writer', name: 'W1' },
      { role: 'writer', name: 'W2' },
      { role: 'cinematographer', name: 'P' },
      { role: 'director', name: 'D' },
    ])
    expect(lines).toEqual([
      { label: 'Director', names: ['D'] },
      { label: 'Writers', names: ['W1', 'W2'] },
      { label: 'Cinematographer', names: ['P'] },
      { label: 'Composer', names: ['C'] },
      { label: 'Cast', names: ['Actor 1', 'Actor 2'] },
    ])
  })

  it('leaves out a role with nobody, and the editor', () => {
    const lines = creditLines([
      { role: 'director', name: 'D' },
      { role: 'editor', name: 'E' },
    ])
    expect(lines).toEqual([{ label: 'Director', names: ['D'] }])
    expect(creditLines([])).toEqual([])
  })

  it('names the first six actors', () => {
    expect(creditLines(cast(10))[0]!.names).toEqual(cast(6).map(({ name }) => name))
  })
})

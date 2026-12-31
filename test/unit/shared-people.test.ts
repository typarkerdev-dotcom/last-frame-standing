import { describe, expect, it } from 'vitest'
import {
  roleNames,
  rolesAcross,
  strongestShared,
  type SharedCredit,
  type SharedRole,
} from '../../shared/utils/shared-people'

let nextId = 0
/** One person's credits: a role, or a role and billing place, on each film. */
function person(name: string, parts: [film: number, role: SharedRole, position?: number][]) {
  const personId = ++nextId
  return parts.map(([filmId, role, position = 1]): SharedCredit => ({
    personId,
    name,
    filmId,
    role,
    position,
  }))
}
const names = (credits: SharedCredit[]) => strongestShared(credits).map(({ name }) => name)

describe('strongestShared', () => {
  it('finds nobody when no one worked on two films', () => {
    expect(strongestShared([])).toEqual([])
    expect(names([...person('A', [[1, 'director']]), ...person('B', [[2, 'director']])])).toEqual(
      [],
    )
  })

  it('does not count two roles on one film as a match', () => {
    const credits = person('A', [
      [1, 'director'],
      [1, 'writer'],
    ])
    expect(strongestShared(credits)).toEqual([])
  })

  it('keeps two people with the same name apart', () => {
    expect(names([...person('Same', [[1, 'cast']]), ...person('Same', [[2, 'cast']])])).toEqual([])
  })

  it('puts the most films first, then the bigger parts', () => {
    const credits = [
      ...person('Cinematographer', [
        [1, 'cinematographer'],
        [2, 'cinematographer'],
      ]),
      ...person('Lead', [
        [3, 'cast', 2],
        [4, 'cast', 3],
      ]),
      ...person('Director', [
        [5, 'director'],
        [6, 'director'],
      ]),
      ...person('Small parts', [
        [7, 'cast', 9],
        [8, 'cast', 10],
        [9, 'cast', 8],
      ]),
    ]
    expect(names(credits)).toEqual(['Small parts', 'Director', 'Lead'])
  })

  it('gives each role on each film for someone with several', () => {
    const [found] = strongestShared(
      person('A', [
        [1, 'cast', 4],
        [1, 'director'],
        [2, 'cast'],
      ]),
    )
    expect(found).toMatchObject({
      name: 'A',
      films: [
        { id: 1, roles: ['director', 'cast'] },
        { id: 2, roles: ['cast'] },
      ],
    })
    expect(rolesAcross(found!)).toEqual({ roles: ['director', 'cast'], differ: true })
  })

  const trilogy = (name: string, role: SharedRole) =>
    person(name, [
      [1, role],
      [2, role],
      [3, role],
    ])

  it('does not let a trilogy fill every place while other films share someone', () => {
    const credits = [
      ...trilogy('Trilogy director', 'director'),
      ...trilogy('Trilogy composer', 'composer'),
      ...trilogy('Trilogy writer', 'writer'),
      ...person('Someone else', [
        [3, 'cast', 9],
        [4, 'cast', 9],
      ]),
    ]
    expect(names(credits)).toEqual(['Trilogy director', 'Trilogy composer', 'Someone else'])
  })

  it('fills the places from the trilogy when nothing else is shared', () => {
    const credits = [
      ...trilogy('Writer', 'writer'),
      ...trilogy('Composer', 'composer'),
      ...trilogy('Cinematographer', 'cinematographer'),
      ...trilogy('Director', 'director'),
    ]
    expect(names(credits)).toEqual(['Director', 'Composer', 'Writer'])
  })
})

it('names roles as a player would read them', () => {
  expect(roleNames(['cast'])).toBe('Actor')
  expect(roleNames(['director', 'writer'])).toBe('Director and writer')
  expect(roleNames(['director', 'writer', 'cast'])).toBe('Director, writer and actor')
})

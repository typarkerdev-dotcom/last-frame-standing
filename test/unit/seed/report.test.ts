import { describe, expect, it } from 'vitest'
import { describeLoad } from '../../../server/seed/report'
import type { SeedData } from '../../../server/seed/shortlist'
import { film } from './fake-tmdb'

const genres = [{ id: 27, name: 'Horror' }]
const data: SeedData = {
  movies: [film(1, { title: 'Alien' }), film(2, { title: 'Halloween', budget: 0 })],
  shortlists: [
    { year: 1980, genreId: null, movieIds: [1, 2] },
    { year: 1980, genreId: 27, movieIds: [2] },
  ],
  thin: [],
}

describe('describeLoad', () => {
  it('counts the films and the missing budgets, and names each list', () => {
    const report = describeLoad(genres, data)
    expect(report).toContain('2 films on 2 lists')
    expect(report).toContain('1 film has no reported budget')
    expect(report).toContain('- 1980: Alien, Halloween')
    expect(report).toContain('- 1980: Halloween')
  })

  it('says how many films have each role, and names the ones without it', () => {
    const report = describeLoad(genres, {
      ...data,
      movies: [
        film(1, { title: 'Alien' }),
        film(2, {
          title: 'Halloween',
          credits: { cast: [{ id: 1, name: 'Jamie Lee Curtis', order: 0 }], crew: [] },
        }),
      ],
    })
    expect(report).toContain('- Director: 1 of 2 films (missing: Halloween)')
    expect(report).toContain('- Cast: 1 of 2 films (missing: Alien)')
    expect(report).toContain('- Editor: 0 of 2 films (missing: Alien, Halloween)')
  })

  it('names no films for a role every film has', () => {
    expect(describeLoad(genres, data)).toMatch(/^- Director: 2 of 2 films$/m)
  })

  it('says when no year was left out', () => {
    expect(describeLoad(genres, data)).toContain('Horror: no years left out')
  })

  it('names the thin years, and says when there are too many to keep the genre', () => {
    const list = (year: number) => ({ year, genreId: 27, movieIds: [2] })
    const lists = (count: number) => Array.from({ length: count }, (_, i) => list(1990 + i))
    const thin = [{ year: 1981, genreId: 27, eligible: 4 }]

    const oneInTen = describeLoad(genres, { ...data, shortlists: lists(9), thin })
    expect(oneInTen).toContain('Horror: 1 of 10 years left out (1981 has 4 films)')
    expect(oneInTen).not.toContain('swap')

    const oneInNine = describeLoad(genres, { ...data, shortlists: lists(8), thin })
    expect(oneInNine).toContain('More than 1 in 10 years are thin, so the rules say to swap')
  })
})

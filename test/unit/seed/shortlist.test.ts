import { describe, expect, it } from 'vitest'
import { buildShortlists, isEligible } from '../../../server/seed/shortlist'
import { fakeTmdb, film } from './fake-tmdb'

const horror = { genres: [{ id: 27, name: 'Horror' }] }
const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i)

describe('isEligible', () => {
  it('accepts a film that sits exactly on the limits', () => {
    expect(isEligible(film(1, { runtime: 40, vote_count: 100 }), 1980)).toBe(true)
  })

  it.each([
    ['a short', { runtime: 39 }],
    ['an unknown runtime', { runtime: null }],
    ['too few votes', { vote_count: 99 }],
    ['no poster', { poster_path: null }],
    ['a documentary', { genres: [{ id: 99, name: 'Documentary' }] }],
    ['a TV movie', { genres: [{ id: 10770, name: 'TV Movie' }] }],
    ['an adult film', { adult: true }],
    ['a video release', { video: true }],
    ['another year', { release_date: '1981-01-01' }],
    ['no release date', { release_date: '' }],
  ])('leaves out %s', (_, overrides) => {
    expect(isEligible(film(1, overrides), 1980)).toBe(false)
  })
})

describe('buildShortlists', () => {
  it('keeps the six films with the most votes, in order', async () => {
    const films = range(1, 9).map((id) => film(id, { vote_count: 1000 + id }))
    const { shortlists } = await buildShortlists(fakeTmdb(films), [1980], [null])
    expect(shortlists).toEqual([{ year: 1980, genreId: null, movieIds: [9, 8, 7, 6, 5, 4] }])
  })

  it('breaks ties by vote average, then by the lower TMDB id', async () => {
    const films = [
      film(5),
      film(3),
      film(4, { vote_average: 8 }),
      film(1, { vote_average: 6 }),
      film(2),
    ]
    const { shortlists } = await buildShortlists(fakeTmdb(films), [1980], [null])
    expect(shortlists[0]!.movieIds).toEqual([4, 2, 3, 5, 1])
  })

  it('breaks a tie the same way when it decides who gets the last place', async () => {
    const films = [
      ...range(1, 5).map((id) => film(id, { vote_count: 2000 })),
      film(20),
      film(10, { vote_average: 8 }),
    ]
    const { shortlists } = await buildShortlists(fakeTmdb(films), [1980], [null])
    expect(shortlists[0]!.movieIds).toEqual([1, 2, 3, 4, 5, 10])
  })

  it('moves to the next film down, over a page break, when one has no poster', async () => {
    const films = range(1, 8).map((id) => film(id, { vote_count: 1000 - id }))
    films[1]!.poster_path = null
    const { shortlists } = await buildShortlists(fakeTmdb(films, 3), [1980], [null])
    expect(shortlists[0]!.movieIds).toEqual([1, 3, 4, 5, 6, 7])
  })

  it('shows five when only five are eligible', async () => {
    const films = range(1, 5).map((id) => film(id, horror))
    const { shortlists, thin } = await buildShortlists(fakeTmdb(films), [1980], [27])
    expect(shortlists[0]!.movieIds).toHaveLength(5)
    expect(thin).toEqual([])
  })

  it('leaves out a genre year with four films and reports it', async () => {
    const films = [
      ...range(1, 4).map((id) => film(id, horror)),
      ...range(5, 7).map((id) => film(id)),
    ]
    const result = await buildShortlists(fakeTmdb(films), [1980], [null, 27])
    expect(result.shortlists.map((s) => s.genreId)).toEqual([null])
    expect(result.thin).toEqual([{ year: 1980, genreId: 27, eligible: 4 }])
  })

  it('returns only the films on a list, once each', async () => {
    const films = range(1, 9).map((id) => film(id, { ...horror, vote_count: 1000 - id }))
    const { movies } = await buildShortlists(fakeTmdb(films), [1980], [null, 27])
    expect(movies.map((m) => m.id).sort()).toEqual([1, 2, 3, 4, 5, 6])
  })

  it('stops when All Genres is thin, since that means TMDB answered wrongly', async () => {
    await expect(buildShortlists(fakeTmdb([film(1)]), [1980], [null])).rejects.toThrow(
      /All Genres.*1980/,
    )
  })
})

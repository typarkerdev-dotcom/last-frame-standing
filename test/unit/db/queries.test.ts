import { beforeAll, describe, expect, it } from 'vitest'
import {
  findCredits,
  findSharedCredits,
  findShortlist,
  listTracks,
} from '../../../server/db/queries'
import { saveShortlists } from '../../../server/seed/save'
import { film } from '../seed/fake-tmdb'
import { createDb, type Db } from '../fresh-db'

const drama = { id: 18, name: 'Drama' }
const horror = { id: 27, name: 'Horror' }

// A real Postgres, in memory, filled by the film loader's own save step.
let db: Db
beforeAll(async () => {
  db = await createDb()
})

describe('with no films loaded', () => {
  it('lists no tracks', async () => {
    expect(await listTracks(db)).toEqual([])
  })
})

describe('with films loaded', () => {
  beforeAll(async () => {
    await saveShortlists(db, [drama, horror], {
      movies: [
        film(11, { title: 'The Shining', genres: [drama, horror], budget: 19_000_000 }),
        film(12, { credits: { cast: [], crew: [] }, budget: 0 }),
        film(13, {
          release_date: '1981-03-01',
          credits: {
            cast: [
              { id: 2, name: 'Second Billed', order: 1 },
              { id: 1, name: 'First Billed', order: 0 },
            ],
            crew: [
              { id: 3, job: 'Director', name: 'Both Jobs' },
              { id: 3, job: 'Writer', name: 'Both Jobs' },
            ],
          },
        }),
      ],
      shortlists: [
        { year: 1981, genreId: null, movieIds: [13] },
        { year: 1980, genreId: 27, movieIds: [11] },
        { year: 1980, genreId: null, movieIds: [12, 11] },
      ],
      thin: [],
    })
  })

  it('lists only the tracks and years with a shortlist, All Genres first', async () => {
    expect(await listTracks(db)).toEqual([
      { slug: 'all-genres', name: 'All Genres', years: [1980, 1981] },
      { slug: 'horror', name: 'Horror', years: [1980] },
    ])
  })

  it("loads one year's films in rank order, with an unknown budget as null", async () => {
    expect(await findShortlist(db, 'all-genres', 1980)).toEqual({
      track: 'all-genres',
      year: 1980,
      films: [
        {
          id: expect.any(Number),
          title: 'Film 12',
          year: 1980,
          director: null,
          posterPath: '/poster-12.jpg',
          budgetUsd: null,
        },
        {
          id: expect.any(Number),
          title: 'The Shining',
          year: 1980,
          director: 'Director 11',
          posterPath: '/poster-11.jpg',
          budgetUsd: 19_000_000,
        },
      ],
    })
  })

  it('keeps a genre track to its own list', async () => {
    const list = await findShortlist(db, 'horror', 1980)
    expect(list?.films.map((f) => f.title)).toEqual(['The Shining'])
  })

  it('finds nothing for a missing year or an unknown track', async () => {
    expect(await findShortlist(db, 'horror', 1981)).toBeNull()
    expect(await findShortlist(db, 'drama', 1980)).toBeNull()
    expect(await findShortlist(db, 'nope', 1980)).toBeNull()
  })

  it("loads one film's credits, each role in billing order", async () => {
    const list = await findShortlist(db, 'all-genres', 1981)
    const credits = await findCredits(db, list!.films[0]!.id)
    expect(credits).toHaveLength(4)
    expect(credits).toContainEqual({ role: 'director', name: 'Both Jobs' })
    expect(credits).toContainEqual({ role: 'writer', name: 'Both Jobs' })
    expect(credits!.filter(({ role }) => role === 'cast').map(({ name }) => name)).toEqual([
      'First Billed',
      'Second Billed',
    ])
  })

  it('tells a film with nobody listed from no film at all', async () => {
    const list = await findShortlist(db, 'all-genres', 1980)
    expect(await findCredits(db, list!.films[0]!.id)).toEqual([])
    expect(await findCredits(db, 999_999)).toBeNull()
  })
  it('finds everyone who worked on two or more of the films, but not for editing', async () => {
    const shared = await createDb()
    const crew = (jobs: [id: number, job: string][]) =>
      jobs.map(([id, job]) => ({ id, job, name: `Person ${id}` }))
    await saveShortlists(shared, [drama], {
      movies: [
        film(21, {
          credits: {
            cast: [{ id: 1, name: 'Person 1', order: 0 }],
            crew: crew([
              [1, 'Director'],
              [2, 'Editor'],
              [3, 'Writer'],
            ]),
          },
        }),
        film(22, {
          credits: {
            cast: [{ id: 1, name: 'Person 1', order: 0 }],
            crew: crew([[2, 'Editor']]),
          },
        }),
        film(23, { credits: { cast: [], crew: crew([[3, 'Writer']]) } }),
      ],
      shortlists: [{ year: 1980, genreId: null, movieIds: [21, 22, 23] }],
      thin: [],
    })
    const { films } = (await findShortlist(shared, 'all-genres', 1980))!
    const [first, second, third] = films.map(({ id }) => id) as [number, number, number]
    const one = { personId: 1, name: 'Person 1', position: 1 }
    const found = await findSharedCredits(shared, [first, second])
    expect(found).toHaveLength(3)
    expect(found).toEqual(
      expect.arrayContaining([
        { ...one, filmId: first, role: 'director' },
        { ...one, filmId: first, role: 'cast' },
        { ...one, filmId: second, role: 'cast' },
      ]),
    )
    expect(await findSharedCredits(shared, [second, third])).toEqual([])
  })
})

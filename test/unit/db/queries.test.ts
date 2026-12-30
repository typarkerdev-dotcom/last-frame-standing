import { PGlite } from '@electric-sql/pglite'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'
import { beforeAll, describe, expect, it } from 'vitest'
import { findShortlist, listTracks } from '../../../server/db/queries'
import * as schema from '../../../server/db/schema'
import { saveShortlists } from '../../../server/seed/save'
import { film } from '../seed/fake-tmdb'

const drama = { id: 18, name: 'Drama' }
const horror = { id: 27, name: 'Horror' }

// A real Postgres, in memory, filled by the film loader's own save step.
let db: ReturnType<typeof drizzle<typeof schema>>
beforeAll(async () => {
  db = drizzle(new PGlite(), { schema })
  await migrate(db, { migrationsFolder: './drizzle' })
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
        film(12, { credits: { crew: [] }, budget: 0 }),
        film(13, { release_date: '1981-03-01' }),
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
})

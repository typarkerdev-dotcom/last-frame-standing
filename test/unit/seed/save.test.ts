import { PGlite } from '@electric-sql/pglite'
import { asc, eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'
import { beforeEach, describe, expect, it } from 'vitest'
import * as schema from '../../../server/db/schema'
import { saveShortlists } from '../../../server/seed/save'
import type { SeedData } from '../../../server/seed/shortlist'
import { film } from './fake-tmdb'

const genres = [
  { id: 18, name: 'Drama' },
  { id: 27, name: 'Horror' },
  { id: 878, name: 'Science Fiction' },
]

function seedData(overrides: Partial<SeedData> = {}): SeedData {
  return {
    movies: [
      film(11, { title: 'The Shining', genres: [genres[0]!, genres[1]!] }),
      film(12, { budget: 0 }),
    ],
    shortlists: [
      { year: 1980, genreId: null, movieIds: [11, 12] },
      { year: 1980, genreId: 27, movieIds: [11] },
    ],
    thin: [],
    ...overrides,
  }
}

// A real Postgres, in memory, built by the project's own migrations.
let db: ReturnType<typeof drizzle<typeof schema>>
beforeEach(async () => {
  db = drizzle(new PGlite(), { schema })
  await migrate(db, { migrationsFolder: './drizzle' })
})

const save = (data: SeedData) => saveShortlists(db, genres, data)
const movie = (tmdbId: number) =>
  db.query.movies.findFirst({ where: eq(schema.movies.tmdbId, tmdbId), with: { genres: true } })
const counts = async () => ({
  movies: await db.$count(schema.movies),
  genres: await db.$count(schema.genres),
  movieGenres: await db.$count(schema.movieGenres),
  shortlists: await db.$count(schema.shortlists),
  shortlistMovies: await db.$count(schema.shortlistMovies),
})

describe('saveShortlists', () => {
  it('saves the details of each film', async () => {
    await save(seedData())
    expect(await movie(11)).toMatchObject({
      title: 'The Shining',
      releaseYear: 1980,
      releaseDate: '1980-06-01',
      director: 'Director 11',
      posterPath: '/poster-11.jpg',
      runtimeMinutes: 100,
      voteCount: 1000,
      budgetUsd: 5_000_000,
    })
    expect((await movie(11))!.genres.map((g) => g.genreId).sort()).toEqual([18, 27])
  })

  it('saves a budget of 0 as empty', async () => {
    await save(seedData())
    expect((await movie(12))!.budgetUsd).toBeNull()
  })

  it('names every director, and leaves the field empty when there is none', async () => {
    const crew = [
      { job: 'Director', name: 'Joel Coen' },
      { job: 'Producer', name: 'Someone Else' },
      { job: 'Director', name: 'Ethan Coen' },
    ]
    await save(
      seedData({
        movies: [film(11, { credits: { crew } }), film(12, { credits: { crew: [] } })],
      }),
    )
    expect((await movie(11))!.director).toBe('Joel Coen, Ethan Coen')
    expect((await movie(12))!.director).toBeNull()
  })

  it('stores the genre list with Horror as the only track', async () => {
    await save(seedData())
    const saved = await db.query.genres.findMany({
      columns: { updatedAt: false },
      orderBy: asc(schema.genres.id),
    })
    expect(saved).toEqual([
      { id: 18, name: 'Drama', slug: 'drama', isTrack: false },
      { id: 27, name: 'Horror', slug: 'horror', isTrack: true },
      { id: 878, name: 'Science Fiction', slug: 'science-fiction', isTrack: false },
    ])
  })

  it('stores each list in rank order with its rules version', async () => {
    await save(seedData())
    const lists = await db.query.shortlists.findMany({
      orderBy: asc(schema.shortlists.id),
      with: { movies: { orderBy: asc(schema.shortlistMovies.rank), with: { movie: true } } },
    })
    expect(
      lists.map((l) => [l.year, l.genreId, l.movies.map((m) => [m.rank, m.movie.tmdbId])]),
    ).toEqual([
      [
        1980,
        null,
        [
          [1, 11],
          [2, 12],
        ],
      ],
      [1980, 27, [[1, 11]]],
    ])
    expect(lists[0]!.rulesVersion).toBe('2026-12-22')
  })

  it('adds nothing when it runs a second time', async () => {
    await save(seedData())
    const first = await counts()
    await save(seedData())
    expect(await counts()).toEqual(first)
    expect(first).toEqual({
      movies: 2,
      genres: 3,
      movieGenres: 3,
      shortlists: 2,
      shortlistMovies: 3,
    })
  })

  it('brings a second run up to date: new details, new order, dropped films and lists', async () => {
    await save(seedData())
    await save({
      movies: [film(12, { title: 'New title' }), film(13)],
      shortlists: [{ year: 1980, genreId: null, movieIds: [12, 13] }],
      thin: [],
    })
    expect(await movie(11)).toBeUndefined()
    expect(await movie(12)).toMatchObject({ title: 'New title', budgetUsd: 5_000_000 })
    expect(await counts()).toMatchObject({ movies: 2, shortlists: 1, shortlistMovies: 2 })
  })

  it('records when each film, genre and list was last fetched', async () => {
    await save(seedData())
    const old = new Date('2026-01-01T00:00:00Z')
    await db.update(schema.movies).set({ updatedAt: old })
    await db.update(schema.genres).set({ updatedAt: old })
    await db.update(schema.shortlists).set({ builtAt: old })
    const start = Date.now()
    await save(seedData())
    const fetched = [
      ...(await db.select({ at: schema.movies.updatedAt }).from(schema.movies)),
      ...(await db.select({ at: schema.genres.updatedAt }).from(schema.genres)),
      ...(await db.select({ at: schema.shortlists.builtAt }).from(schema.shortlists)),
    ]
    expect(fetched).toHaveLength(7)
    for (const { at } of fetched) expect(at.getTime()).toBeGreaterThanOrEqual(start)
  })

  it('removes a genre TMDB no longer lists', async () => {
    await save(seedData())
    await saveShortlists(db, genres.slice(0, 2), seedData())
    expect((await db.select().from(schema.genres)).map((g) => g.id).sort()).toEqual([18, 27])
  })

  it('changes nothing when part of the save fails', async () => {
    await save(seedData())
    const bad = seedData({
      movies: [film(11, { title: 'Half saved' }), film(12, { vote_count: -1 })],
    })
    await expect(save(bad)).rejects.toThrow()
    expect((await movie(11))!.title).toBe('The Shining')
  })
})

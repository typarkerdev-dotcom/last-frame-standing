import { asc, eq } from 'drizzle-orm'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import * as schema from '../../../server/db/schema'
import { saveShortlists } from '../../../server/seed/save'
import type { SeedData } from '../../../server/seed/shortlist'
import { film } from './fake-tmdb'
import { createDb, emptyDb, type Db } from '../fresh-db'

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

const noCredits = { cast: [], crew: [] }

let db: Db
beforeAll(async () => {
  db = await createDb()
})
beforeEach(() => emptyDb(db))

const save = (data: SeedData) => saveShortlists(db, genres, data)
const movie = (tmdbId: number) =>
  db.query.movies.findFirst({ where: eq(schema.movies.tmdbId, tmdbId), with: { genres: true } })
/** Who's credited on a film, by role, in stored order. */
async function credits(tmdbId: number) {
  const { movieCredits, movies, people } = schema
  const rows = await db
    .select({ role: movieCredits.role, name: people.name, position: movieCredits.position })
    .from(movieCredits)
    .innerJoin(movies, eq(movieCredits.movieId, movies.id))
    .innerJoin(people, eq(movieCredits.personId, people.id))
    .where(eq(movies.tmdbId, tmdbId))
    .orderBy(asc(movieCredits.position))
  const byRole: Record<string, string[]> = {}
  for (const { role, name, position } of rows) {
    const names = (byRole[role] ??= [])
    names.push(name)
    expect(position).toBe(names.length)
  }
  return byRole
}
const counts = async () => ({
  movies: await db.$count(schema.movies),
  genres: await db.$count(schema.genres),
  movieGenres: await db.$count(schema.movieGenres),
  people: await db.$count(schema.people),
  movieCredits: await db.$count(schema.movieCredits),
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
      { id: 1, job: 'Director', name: 'Joel Coen' },
      { id: 2, job: 'Producer', name: 'Someone Else' },
      { id: 3, job: 'Director', name: 'Ethan Coen' },
    ]
    await save(
      seedData({
        movies: [film(11, { credits: { cast: [], crew } }), film(12, { credits: noCredits })],
      }),
    )
    expect((await movie(11))!.director).toBe('Joel Coen, Ethan Coen')
    expect((await movie(12))!.director).toBeNull()
  })

  it('stores the key crew and the cast by role, in billing order', async () => {
    const crew = [
      { id: 1, job: 'Director', name: 'Stanley Kubrick' },
      { id: 2, job: 'Producer', name: 'Not Stored' },
      { id: 1, job: 'Screenplay', name: 'Stanley Kubrick' },
      { id: 3, job: 'Screenplay', name: 'Diane Johnson' },
      { id: 4, job: 'Novel', name: 'Stephen King' },
      { id: 5, job: 'Director of Photography', name: 'John Alcott' },
      { id: 6, job: 'Original Music Composer', name: 'Wendy Carlos' },
      { id: 7, job: 'Editor', name: 'Ray Lovejoy' },
    ]
    const cast = [
      { id: 9, name: 'Shelley Duvall', order: 1 },
      { id: 8, name: 'Jack Nicholson', order: 0 },
    ]
    await save(seedData({ movies: [film(11, { credits: { cast, crew } }), film(12)] }))
    expect(await credits(11)).toEqual({
      director: ['Stanley Kubrick'],
      writer: ['Stanley Kubrick', 'Diane Johnson'],
      cinematographer: ['John Alcott'],
      composer: ['Wendy Carlos'],
      editor: ['Ray Lovejoy'],
      cast: ['Jack Nicholson', 'Shelley Duvall'],
    })
  })

  it('stores a person once, by TMDB id, however many films and roles they have', async () => {
    const both = {
      cast: [{ id: 1, name: 'John Carpenter', order: 0 }],
      crew: [
        { id: 1, job: 'Director', name: 'John Carpenter' },
        { id: 1, job: 'Original Music Composer', name: 'John Carpenter' },
      ],
    }
    await save(seedData({ movies: [film(11, { credits: both }), film(12, { credits: both })] }))
    expect(await counts()).toMatchObject({ people: 1, movieCredits: 6 })
  })

  it('credits a person once in a role TMDB lists them under twice', async () => {
    const twice = {
      cast: [
        { id: 1, name: 'Eddie Murphy', order: 0 },
        { id: 1, name: 'Eddie Murphy', order: 1 },
        { id: 2, name: 'Arsenio Hall', order: 2 },
      ],
      crew: [
        { id: 3, job: 'Writer', name: 'A Writer' },
        { id: 3, job: 'Screenplay', name: 'A Writer' },
      ],
    }
    await save(seedData({ movies: [film(11, { credits: twice }), film(12)] }))
    expect(await credits(11)).toEqual({
      cast: ['Eddie Murphy', 'Arsenio Hall'],
      writer: ['A Writer'],
    })
  })

  it('keeps the ten top-billed cast members', async () => {
    const cast = Array.from({ length: 12 }, (_, i) => ({ id: i + 1, name: `Actor ${i}`, order: i }))
    await save(seedData({ movies: [film(11, { credits: { cast, crew: [] } }), film(12)] }))
    const names = (await credits(11)).cast!
    expect(names).toHaveLength(10)
    expect(names.at(-1)).toBe('Actor 9')
  })

  it('loads films with no credits at all', async () => {
    await save(
      seedData({
        movies: [film(11, { credits: noCredits }), film(12, { credits: noCredits })],
      }),
    )
    expect(await counts()).toMatchObject({ movies: 2, people: 0, movieCredits: 0 })
  })

  it('brings credits up to date, and removes people no film needs any more', async () => {
    await save(seedData())
    const crew = [{ id: 1012, job: 'Director', name: 'New name' }]
    await save(
      seedData({
        movies: [film(11, { credits: noCredits }), film(12, { credits: { cast: [], crew } })],
      }),
    )
    expect(await credits(11)).toEqual({})
    expect(await credits(12)).toEqual({ director: ['New name'] })
    expect((await db.select().from(schema.people)).map((p) => p.id)).toEqual([1012])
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
      people: 2,
      movieCredits: 2,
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
    await db.update(schema.people).set({ updatedAt: old })
    await db.update(schema.shortlists).set({ builtAt: old })
    const start = Date.now()
    await save(seedData())
    const fetched = [
      ...(await db.select({ at: schema.movies.updatedAt }).from(schema.movies)),
      ...(await db.select({ at: schema.genres.updatedAt }).from(schema.genres)),
      ...(await db.select({ at: schema.people.updatedAt }).from(schema.people)),
      ...(await db.select({ at: schema.shortlists.builtAt }).from(schema.shortlists)),
    ]
    expect(fetched).toHaveLength(9)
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

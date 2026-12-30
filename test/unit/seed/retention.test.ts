import { PGlite } from '@electric-sql/pglite'
import { eq, getTableName, isTable } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'
import { beforeEach, describe, expect, it } from 'vitest'
import * as schema from '../../../server/db/schema'
import {
  checkNotShrunk,
  deleteAllFilms,
  deleteOldFilms,
  describeCleanup,
} from '../../../server/seed/retention'
import { saveShortlists } from '../../../server/seed/save'
import type { SeedData } from '../../../server/seed/shortlist'
import { film } from './fake-tmdb'

const genreList = [
  { id: 18, name: 'Drama' },
  { id: 27, name: 'Horror' },
]

const lists = (genreId: number | null, years: number[]) =>
  years.map((year) => ({ year, genreId, movieIds: [11] }))

const data = (overrides: Partial<SeedData> = {}): SeedData => ({
  movies: [film(11), film(12)],
  shortlists: [
    { year: 1980, genreId: null, movieIds: [11, 12] },
    { year: 1980, genreId: 27, movieIds: [11] },
  ],
  thin: [],
  ...overrides,
})

/** Every table that holds film data. A new table counts as one until it's left out here. */
const tables = Object.values(schema)
  .filter((value) => isTable(value))
  .filter((table) => table !== schema.playCounts)

let db: ReturnType<typeof drizzle<typeof schema>>
beforeEach(async () => {
  db = drizzle(new PGlite(), { schema })
  await migrate(db, { migrationsFolder: './drizzle' })
})

async function counts() {
  const all: Record<string, number> = {}
  for (const table of tables) all[getTableName(table)] = await db.$count(table)
  return all
}

async function setFetched(date: Date) {
  await db.update(schema.movies).set({ updatedAt: date })
  await db.update(schema.genres).set({ updatedAt: date })
  await db.update(schema.shortlists).set({ builtAt: date })
}

const full = { movies: 2, genres: 2, movie_genres: 2, shortlists: 2, shortlist_movies: 3 }
const empty = { movies: 0, genres: 0, movie_genres: 0, shortlists: 0, shortlist_movies: 0 }

describe('deleteOldFilms', () => {
  const now = new Date('2027-07-01T14:00:00Z')

  it('keeps everything while the last refresh is recent enough', async () => {
    await saveShortlists(db, genreList, data())
    await setFetched(new Date('2027-03-01T14:00:00Z')) // 122 days, four missed refreshes
    expect(await deleteOldFilms(db, now)).toEqual({
      deleted: 0,
      oldest: new Date('2027-03-01T14:00:00Z'),
    })
    expect(await counts()).toEqual(full)
  })

  it('deletes everything that would pass 6 months before the next monthly run', async () => {
    await saveShortlists(db, genreList, data())
    await setFetched(new Date('2027-02-01T14:00:00Z')) // 6 months old on August 1
    expect(await deleteOldFilms(db, now)).toEqual({ deleted: 2, oldest: null })
    expect(await counts()).toEqual(empty)
  })

  it('deletes only the rows that are too old', async () => {
    await saveShortlists(db, genreList, data())
    await setFetched(now)
    await db
      .update(schema.movies)
      .set({ updatedAt: new Date('2026-12-30T00:00:00Z') })
      .where(eq(schema.movies.tmdbId, 12))
    expect(await deleteOldFilms(db, now)).toEqual({ deleted: 1, oldest: now })
    expect(await counts()).toMatchObject({ movies: 1, shortlists: 2, shortlist_movies: 2 })
  })

  it('copes with an empty database', async () => {
    expect(await deleteOldFilms(db, now)).toEqual({ deleted: 0, oldest: null })
  })
})

describe('describeCleanup', () => {
  it('says when the films will go if the refresh keeps failing', () => {
    const oldest = new Date('2027-03-01T14:00:00Z')
    expect(describeCleanup({ deleted: 0, oldest })).toContain('2027-07-24')
  })

  it('says when old films were deleted and none are left', () => {
    const text = describeCleanup({ deleted: 536, oldest: null })
    expect(text).toContain('536')
    expect(text).toContain('no films')
  })
})

describe('deleteAllFilms', () => {
  it('empties every film table and keeps the play counts', async () => {
    await saveShortlists(db, genreList, data())
    await db.insert(schema.playCounts).values({ signal: 'run-started', count: 3 })
    expect(await counts()).toEqual(full)
    await deleteAllFilms(db)
    expect(await counts()).toEqual(empty)
    expect(await db.$count(schema.playCounts)).toBe(1)
  })

  it('never gives an old film id to another film', async () => {
    await saveShortlists(db, genreList, data())
    const before = (await db.select().from(schema.movies)).map((m) => m.id)
    await deleteAllFilms(db)
    await saveShortlists(db, genreList, data())
    const after = (await db.select().from(schema.movies)).map((m) => m.id)
    expect(after.filter((id) => before.includes(id))).toEqual([])
  })
})

describe('checkNotShrunk', () => {
  const years = [1980, 1981, 1982, 1983]
  beforeEach(() =>
    saveShortlists(
      db,
      genreList,
      data({ shortlists: [...lists(null, years), ...lists(27, years)] }),
    ),
  )

  it('refuses new data that would lose more than half of a track', async () => {
    const shrunk = data({ shortlists: [...lists(null, years), ...lists(27, [1980])] })
    await expect(checkNotShrunk(db, shrunk)).rejects.toThrow(/Horror.*4.*1/)
  })

  it('refuses new data that would lose a whole track', async () => {
    const shrunk = data({ shortlists: lists(null, years) })
    await expect(checkNotShrunk(db, shrunk)).rejects.toThrow('Horror')
  })

  it('allows a few years to drop out', async () => {
    const fewer = data({ shortlists: [...lists(null, years), ...lists(27, [1980, 1981])] })
    await expect(checkNotShrunk(db, fewer)).resolves.toBeUndefined()
  })

  it('allows the first load into an empty database', async () => {
    await deleteAllFilms(db)
    await expect(checkNotShrunk(db, data())).resolves.toBeUndefined()
  })
})

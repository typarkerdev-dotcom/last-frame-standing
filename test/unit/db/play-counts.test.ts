import { PGlite } from '@electric-sql/pglite'
import { sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'
import { beforeEach, expect, it } from 'vitest'
import { addPlayCounts, readNumbers } from '../../../server/db/play-counts'
import * as schema from '../../../server/db/schema'
import { saveShortlists } from '../../../server/seed/save'
import type { PlayCount } from '../../../shared/utils/signals'
import { film } from '../seed/fake-tmdb'

const drama = { id: 18, name: 'Drama' }
const horror = { id: 27, name: 'Horror' }
const skip = (year: number, track = 'horror'): PlayCount => ({
  signal: 'year-skipped',
  track,
  year,
})

let db: ReturnType<typeof drizzle<typeof schema>>
beforeEach(async () => {
  db = drizzle(new PGlite(), { schema })
  await migrate(db, { migrationsFolder: './drizzle' })
})

const loadFilms = () =>
  saveShortlists(db, [drama, horror], {
    movies: [film(11, { genres: [horror] }), film(12, { release_date: '1981-03-01' })],
    shortlists: [
      { year: 1980, genreId: 27, movieIds: [11] },
      { year: 1981, genreId: null, movieIds: [12] },
    ],
    thin: [],
  })

it('has zeros before anything is counted', async () => {
  const { totals, ...rest } = await readNumbers(db, null)
  expect(Object.values(totals)).toEqual([0, 0, 0, 0, 0, 0, 0])
  expect(rest).toEqual({ skips: [], since: null, filmDataAgeDays: null })
})

it('adds up counts from one request and the next in one row a day', async () => {
  await loadFilms()
  await addPlayCounts(db, [{ signal: 'run-started' }, skip(1980), skip(1980)])
  await addPlayCounts(db, [{ signal: 'run-started' }, skip(1980), skip(1981, 'all-genres')])

  const rows = await db.select().from(schema.playCounts)
  expect(rows.map(({ signal, count }) => [signal, count]).sort()).toEqual([
    ['run-started', 2],
    ['year-skipped', 1],
    ['year-skipped', 3],
  ])
  const numbers = await readNumbers(db, 7)
  expect(numbers.totals).toMatchObject({ 'run-started': 2, 'year-skipped': 4, 'play-again': 0 })
  expect(numbers.skips).toEqual([
    { track: 'horror', year: 1980, count: 3 },
    { track: 'all-genres', year: 1981, count: 1 },
  ])
  expect(numbers.since).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  expect(numbers.filmDataAgeDays).toBe(0)
})

it('leaves out skips of shortlists that do not exist', async () => {
  await loadFilms()
  await addPlayCounts(db, [skip(1981), skip(1980, 'made-up')])
  expect(await db.select().from(schema.playCounts)).toEqual([])
})

it('leaves out days before the period', async () => {
  await addPlayCounts(db, [{ signal: 'play-again' }])
  await db.execute(sql`insert into play_counts (day, signal, count)
    select day - 6, signal, 10 from play_counts union all
    select day - 7, signal, 100 from play_counts`)
  expect((await readNumbers(db, 7)).totals['play-again']).toBe(11)
  expect((await readNumbers(db, 30)).totals['play-again']).toBe(111)
})

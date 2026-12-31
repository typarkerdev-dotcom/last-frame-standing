// Keeps stored TMDB data within TMDB's API terms: nothing older than 6 months
// (section 1.C), and all of it deleted if the license ends (section 1.D).
// See "Keep the films fresh" in README.md.
import { count, eq, lt, min, sql } from 'drizzle-orm'
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core'
import * as schema from '../db/schema.ts'
import { rules } from './rules.ts'
import type { SeedData } from './shortlist.ts'

const { genres, movieCredits, movieGenres, movies, people, shortlistMovies, shortlists } = schema

type Db<T extends PgQueryResultHKT> = PgDatabase<T, typeof schema>

/**
 * How old a row can be before the cleanup deletes it. Six months can be as
 * short as 181 days, and the next monthly run can be 31 days away, so rows go
 * at 145 days rather than pass the limit between runs.
 */
const KEEP_DAYS = 145
const DAY_MS = 24 * 60 * 60 * 1000

export interface Cleanup {
  /** How many films were deleted for being too old. */
  deleted: number
  /** When the oldest film left was fetched, or null when there are none. */
  oldest: Date | null
}

/** Deletes every row that hasn't been refreshed in `KEEP_DAYS`. Rows that belong to one go too. */
export async function deleteOldFilms<T extends PgQueryResultHKT>(
  db: Db<T>,
  now = new Date(),
): Promise<Cleanup> {
  const cutoff = new Date(now.getTime() - KEEP_DAYS * DAY_MS)
  return db.transaction(async (tx) => {
    const deleted = await tx
      .delete(movies)
      .where(lt(movies.updatedAt, cutoff))
      .returning({ id: movies.id })
    await tx.delete(shortlists).where(lt(shortlists.builtAt, cutoff))
    await tx.delete(people).where(lt(people.updatedAt, cutoff))
    await tx.delete(genres).where(lt(genres.updatedAt, cutoff))
    const [left] = await tx.select({ oldest: min(movies.updatedAt) }).from(movies)
    return { deleted: deleted.length, oldest: left!.oldest }
  })
}

/** A Markdown summary of a cleanup, for the log and the GitHub Actions run page. */
export function describeCleanup({ deleted, oldest }: Cleanup): string {
  const lines = ['## Old film data', '', `${deleted} films deleted for being too old.`]
  if (oldest) {
    const day = (date: Date) => date.toISOString().slice(0, 10)
    const expires = new Date(oldest.getTime() + KEEP_DAYS * DAY_MS)
    lines.push(
      `The oldest film data left is from ${day(oldest)}. ` +
        `Without a successful load, it's deleted by the first run after ${day(expires)}.`,
    )
  } else {
    lines.push('The database has no films, so the game has nothing to show until they are loaded.')
  }
  return lines.join('\n')
}

/**
 * Deletes everything that came from TMDB. The tables are named one by one, so a
 * later table that points at a film stops this with an error instead of being
 * emptied too. Ids carry on from where they were, so a run saved in a browser
 * never matches a different film.
 */
export async function deleteAllFilms<T extends PgQueryResultHKT>(db: Db<T>): Promise<void> {
  await db.execute(
    sql`truncate table ${shortlistMovies}, ${shortlists}, ${movieGenres}, ${movieCredits},
      ${movies}, ${genres}, ${people}`,
  )
}

/**
 * Stops a load whose new data would lose more than half of a track's years.
 * That's far more likely to be a bad answer from TMDB than a real change, and
 * nobody is watching a scheduled load. A track taken out of the rules is fine.
 */
export async function checkNotShrunk<T extends PgQueryResultHKT>(
  db: Db<T>,
  data: SeedData,
): Promise<void> {
  const stored = await db
    .select({ genreId: shortlists.genreId, name: genres.name, years: count() })
    .from(shortlists)
    .leftJoin(genres, eq(shortlists.genreId, genres.id))
    .groupBy(shortlists.genreId, genres.name)
  for (const { genreId, name, years } of stored) {
    if (genreId !== null && !rules.genreTracks.includes(genreId)) continue
    const now = data.shortlists.filter((list) => list.genreId === genreId).length
    if (now * 2 < years) {
      throw new Error(
        `${name ?? 'All Genres'} would drop from ${years} years to ${now}. Nothing was saved.`,
      )
    }
  }
}

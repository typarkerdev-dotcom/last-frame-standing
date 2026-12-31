import { and, asc, eq, isNull } from 'drizzle-orm'
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core'
import type { Credit } from '../../shared/utils/cast-and-crew.ts'
import { ALL_GENRES, type Shortlist, type Track } from '../../shared/utils/run.ts'
import * as schema from './schema.ts'

const { genres, movieCredits, movies, people, shortlistMovies, shortlists } = schema

type Db<T extends PgQueryResultHKT> = PgDatabase<T, typeof schema>

/** Every track with at least one shortlist, All Genres first, and the years each one has. */
export async function listTracks<T extends PgQueryResultHKT>(db: Db<T>): Promise<Track[]> {
  const rows = await db
    .select({ year: shortlists.year, slug: genres.slug, name: genres.name })
    .from(shortlists)
    .leftJoin(genres, eq(shortlists.genreId, genres.id))
    .orderBy(asc(genres.name), asc(shortlists.year))

  const tracks = new Map<string, Track>()
  for (const row of rows) {
    const slug = row.slug ?? ALL_GENRES
    const track = tracks.get(slug) ?? { slug, name: row.name ?? 'All Genres', years: [] }
    track.years.push(row.year)
    tracks.set(slug, track)
  }
  // Postgres sorts the empty genre last; players see it first.
  return [...tracks.values()].sort(
    (a, b) => Number(b.slug === ALL_GENRES) - Number(a.slug === ALL_GENRES),
  )
}

/** One year on one track, in stored rank order, or null if the track has no list for that year. */
export async function findShortlist<T extends PgQueryResultHKT>(
  db: Db<T>,
  trackSlug: string,
  year: number,
): Promise<Shortlist | null> {
  const films = await db
    .select({
      id: movies.id,
      title: movies.title,
      year: movies.releaseYear,
      director: movies.director,
      posterPath: movies.posterPath,
      budgetUsd: movies.budgetUsd,
    })
    .from(shortlists)
    .leftJoin(genres, eq(shortlists.genreId, genres.id))
    .innerJoin(shortlistMovies, eq(shortlistMovies.shortlistId, shortlists.id))
    .innerJoin(movies, eq(shortlistMovies.movieId, movies.id))
    .where(
      and(
        eq(shortlists.year, year),
        trackSlug === ALL_GENRES ? isNull(shortlists.genreId) : eq(genres.slug, trackSlug),
      ),
    )
    .orderBy(asc(shortlistMovies.rank))
  return films.length > 0 ? { track: trackSlug, year, films } : null
}

/** Everyone stored for one film, each role in billing order, or null if there's no such film. */
export async function findCredits<T extends PgQueryResultHKT>(
  db: Db<T>,
  movieId: number,
): Promise<Credit[] | null> {
  // Joined from the film, so one that TMDB lists nobody for still has a row.
  const rows = await db
    .select({ role: movieCredits.role, name: people.name })
    .from(movies)
    .leftJoin(movieCredits, eq(movieCredits.movieId, movies.id))
    .leftJoin(people, eq(people.id, movieCredits.personId))
    .where(eq(movies.id, movieId))
    .orderBy(asc(movieCredits.role), asc(movieCredits.position))
  if (rows.length === 0) return null
  return rows.flatMap(({ role, name }) => (role && name ? [{ role, name }] : []))
}

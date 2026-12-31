import { eq, inArray, notExists, notInArray, sql } from 'drizzle-orm'
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core'
import * as schema from '../db/schema.ts'
import { creditsOf } from './credits.ts'
import { rules } from './rules.ts'
import type { SeedData } from './shortlist.ts'
import type { TmdbGenre, TmdbMovie } from './tmdb.ts'

const { genres, movieCredits, movieGenres, movies, people, shortlistMovies, shortlists } = schema

function toRow(movie: TmdbMovie) {
  const directors = movie.credits.crew.filter((person) => person.job === 'Director')
  return {
    tmdbId: movie.id,
    title: movie.title,
    releaseYear: Number(movie.release_date.slice(0, 4)),
    releaseDate: movie.release_date,
    director: directors.map((person) => person.name).join(', ') || null,
    posterPath: movie.poster_path,
    runtimeMinutes: movie.runtime,
    voteCount: movie.vote_count,
    voteAverage: movie.vote_average,
    // TMDB sends 0 for a budget it doesn't know.
    budgetUsd: movie.budget || null,
    updatedAt: new Date(),
  }
}

/** Postgres takes at most 65,535 values in one statement, and there are thousands of credits. */
function* batches<T>(rows: T[], size = 5000): Generator<T[]> {
  for (let i = 0; i < rows.length; i += size) yield rows.slice(i, i + size)
}

/**
 * Makes the database match `data`: updates what's there, adds what's new, and
 * removes genres, lists, films and people that no longer qualify (TMDB's terms don't let us
 * keep data we've stopped refreshing). It all happens in one transaction, so a
 * failure leaves the old lists in place.
 */
export async function saveShortlists<T extends PgQueryResultHKT>(
  db: PgDatabase<T, typeof schema>,
  genreList: TmdbGenre[],
  data: SeedData,
): Promise<void> {
  await db.transaction(async (tx) => {
    for (const { id, name } of genreList) {
      const row = {
        name,
        slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        isTrack: rules.genreTracks.includes(id),
        updatedAt: new Date(),
      }
      await tx
        .insert(genres)
        .values({ id, ...row })
        .onConflictDoUpdate({ target: genres.id, set: row })
    }

    const movieIds = new Map<number, number>()
    for (const movie of data.movies) {
      const row = toRow(movie)
      const [saved] = await tx
        .insert(movies)
        .values(row)
        .onConflictDoUpdate({ target: movies.tmdbId, set: row })
        .returning({ id: movies.id })
      movieIds.set(movie.id, saved!.id)
    }

    const savedMovieIds = [...movieIds.values()]
    await tx.delete(movieGenres).where(inArray(movieGenres.movieId, savedMovieIds))
    await tx.insert(movieGenres).values(
      data.movies.flatMap((movie) =>
        movie.genres.map((genre) => ({
          movieId: movieIds.get(movie.id)!,
          genreId: genre.id,
        })),
      ),
    )

    const credits = data.movies.flatMap((movie) =>
      creditsOf(movie).map((credit) => ({ ...credit, movieId: movieIds.get(movie.id)! })),
    )
    const updatedAt = new Date()
    const credited = new Map(credits.map(({ person }) => [person.id, { ...person, updatedAt }]))
    for (const batch of batches([...credited.values()])) {
      await tx
        .insert(people)
        .values(batch)
        .onConflictDoUpdate({
          target: people.id,
          set: { name: sql`excluded.name`, updatedAt: sql`excluded.updated_at` },
        })
    }
    await tx.delete(movieCredits).where(inArray(movieCredits.movieId, savedMovieIds))
    for (const batch of batches(credits)) {
      await tx.insert(movieCredits).values(
        batch.map(({ movieId, role, position, person }) => ({
          movieId,
          role,
          position,
          personId: person.id,
        })),
      )
    }

    const savedListIds: number[] = []
    for (const { year, genreId, movieIds: tmdbIds } of data.shortlists) {
      const [list] = await tx
        .insert(shortlists)
        .values({ year, genreId, rulesVersion: rules.version })
        .onConflictDoUpdate({
          target: [shortlists.year, shortlists.genreId],
          set: { rulesVersion: rules.version, builtAt: sql`now()` },
        })
        .returning({ id: shortlists.id })
      savedListIds.push(list!.id)
      await tx.delete(shortlistMovies).where(eq(shortlistMovies.shortlistId, list!.id))
      await tx.insert(shortlistMovies).values(
        tmdbIds.map((tmdbId, index) => ({
          shortlistId: list!.id,
          movieId: movieIds.get(tmdbId)!,
          rank: index + 1,
        })),
      )
    }

    await tx.delete(shortlists).where(notInArray(shortlists.id, savedListIds))
    await tx.delete(movies).where(notInArray(movies.id, savedMovieIds))
    await tx
      .delete(people)
      .where(notExists(tx.select().from(movieCredits).where(eq(movieCredits.personId, people.id))))
    await tx.delete(genres).where(
      notInArray(
        genres.id,
        genreList.map((genre) => genre.id),
      ),
    )
  })
}

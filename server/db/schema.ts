// Drizzle schema for Last Frame Standing.
//
// The film tables hold what the All Genres and Horror shortlists need. A seed
// script fills them from TMDB ahead of time; players only read them. Playing
// adds only to `playCounts`.
// Facts and their Wikipedia credits come in a later pull request.
// See docs/data-model.md for the diagram and the reasoning.
// Drizzle docs: https://orm.drizzle.team/docs/sql-schema-declaration
import { relations, sql } from 'drizzle-orm'
import {
  bigint,
  boolean,
  check,
  date,
  index,
  integer,
  pgTable,
  primaryKey,
  real,
  smallint,
  text,
  timestamp,
  unique,
} from 'drizzle-orm/pg-core'
import type { Signal } from '../../shared/utils/signals.ts'

/**
 * One film. TMDB's id is unique, so re-running the seed updates a row
 * instead of adding a duplicate.
 */
export const movies = pgTable(
  'movies',
  {
    id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
    tmdbId: integer('tmdb_id').notNull().unique(),
    title: text('title').notNull(),
    /** Year of TMDB's primary release date; the year the game files this film under. */
    releaseYear: smallint('release_year').notNull(),
    releaseDate: date('release_date', { mode: 'string' }),
    director: text('director'),
    /** TMDB poster path, e.g. "/abc123.jpg". The app adds the image base URL. */
    posterPath: text('poster_path'),
    runtimeMinutes: smallint('runtime_minutes'),
    /** The shortlist rules rank by vote count, then vote average. */
    voteCount: integer('vote_count').notNull().default(0),
    voteAverage: real('vote_average'),
    /**
     * Production budget in whole US dollars, as reported. Empty means not
     * reported, and the app shows "Budget not reported". TMDB sends 0 for an
     * unknown budget; the seed stores that as empty, and a check stops 0.
     */
    budgetUsd: bigint('budget_usd', { mode: 'number' }),
    /** When this row was last fetched from TMDB. See server/seed/retention.ts. */
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('movies_release_year_idx').on(t.releaseYear),
    check('movies_release_year_check', sql`${t.releaseYear} between 1880 and 2100`),
    check('movies_vote_count_check', sql`${t.voteCount} >= 0`),
    check('movies_budget_positive_check', sql`${t.budgetUsd} is null or ${t.budgetUsd} > 0`),
  ],
)

/** TMDB's full genre list. `isTrack` marks the genres offered as genre tracks (Horror first). */
export const genres = pgTable('genres', {
  /** TMDB's own genre id, which is stable (Horror is 27). */
  id: integer('id').primaryKey(),
  name: text('name').notNull(),
  /** URL-safe name, e.g. "horror". */
  slug: text('slug').notNull().unique(),
  isTrack: boolean('is_track').notNull().default(false),
  /** When this row was last fetched from TMDB. */
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

/**
 * Every TMDB genre each movie has. TMDB marks no main genre, so all of them
 * count. Fetched with the movie, so `movies.updatedAt` gives these rows' age.
 */
export const movieGenres = pgTable(
  'movie_genres',
  {
    movieId: integer('movie_id')
      .notNull()
      .references(() => movies.id, { onDelete: 'cascade' }),
    genreId: integer('genre_id')
      .notNull()
      .references(() => genres.id, { onDelete: 'cascade' }),
  },
  (t) => [
    primaryKey({ columns: [t.movieId, t.genreId] }),
    // Find every movie in one genre without scanning the whole table.
    index('movie_genres_genre_idx').on(t.genreId, t.movieId),
  ],
)

/** What someone did on a film. `cast` is the top-billed actors. */
export const creditRoles = [
  'director',
  'writer',
  'cinematographer',
  'composer',
  'editor',
  'cast',
] as const
export type CreditRole = (typeof creditRoles)[number]

/** Everyone credited on a stored film, once each. */
export const people = pgTable('people', {
  /** TMDB's own person id. Names aren't unique, so match people by this. */
  id: integer('id').primaryKey(),
  name: text('name').notNull(),
  /** When this row was last fetched from TMDB. */
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

/**
 * Who did what on each film. One person can have several roles on a film. A film
 * TMDB has nobody for in a role has no row for it. Fetched with the movie, so
 * `movies.updatedAt` gives these rows' age.
 */
export const movieCredits = pgTable(
  'movie_credits',
  {
    movieId: integer('movie_id')
      .notNull()
      .references(() => movies.id, { onDelete: 'cascade' }),
    role: text('role', { enum: creditRoles }).notNull(),
    /** 1 is first. For cast it's the billing order. */
    position: smallint('position').notNull(),
    personId: integer('person_id')
      .notNull()
      .references(() => people.id, { onDelete: 'cascade' }),
  },
  (t) => [
    // Its index also serves "load one film's credits".
    primaryKey({ columns: [t.movieId, t.role, t.position] }),
    unique('movie_credits_person_unique').on(t.movieId, t.role, t.personId),
    // Find every film someone worked on.
    index('movie_credits_person_idx').on(t.personId, t.movieId),
    check(
      'movie_credits_role_check',
      sql`${t.role} in ('director', 'writer', 'cinematographer', 'composer', 'editor', 'cast')`,
    ),
    check('movie_credits_position_check', sql`${t.position} >= 1`),
  ],
)

/**
 * The films offered for one year on one track. An empty genre is the
 * All Genres track. A Horror year with fewer than 5 eligible films gets no
 * row, so the run skips it.
 */
export const shortlists = pgTable(
  'shortlists',
  {
    id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
    year: smallint('year').notNull(),
    /** Empty for All Genres, otherwise the genre track. */
    genreId: integer('genre_id').references(() => genres.id, { onDelete: 'cascade' }),
    /** Which version of the shortlist rules built this list, e.g. "2026-12-22". */
    rulesVersion: text('rules_version').notNull(),
    /** When this list and its places were last fetched from TMDB. */
    builtAt: timestamp('built_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // One list per year and track. Its index serves "load one year, one track".
    unique('shortlists_year_genre_unique').on(t.year, t.genreId).nullsNotDistinct(),
    // Load a whole track across its years.
    index('shortlists_genre_year_idx').on(t.genreId, t.year),
  ],
)

/** The films on a shortlist with their stored rank, 1 to 6. The app shuffles them for display. */
export const shortlistMovies = pgTable(
  'shortlist_movies',
  {
    shortlistId: integer('shortlist_id')
      .notNull()
      .references(() => shortlists.id, { onDelete: 'cascade' }),
    movieId: integer('movie_id')
      .notNull()
      .references(() => movies.id, { onDelete: 'cascade' }),
    rank: smallint('rank').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.shortlistId, t.movieId] }),
    unique('shortlist_movies_rank_unique').on(t.shortlistId, t.rank),
    index('shortlist_movies_movie_idx').on(t.movieId),
    check('shortlist_movies_rank_check', sql`${t.rank} between 1 and 6`),
  ],
)

/**
 * How often each thing happened in the game, per day. Only totals: no row for a
 * player, a visit or a run. See shared/utils/signals.ts for the signals.
 */
export const playCounts = pgTable(
  'play_counts',
  {
    /** The day in Tyler's time zone, not the player's. */
    day: date('day', { mode: 'string' })
      .notNull()
      .default(sql`(now() at time zone 'America/Los_Angeles')::date`),
    signal: text('signal').$type<Signal>().notNull(),
    /** The skipped shortlist's track slug and year. Empty for every other signal. */
    track: text('track'),
    year: smallint('year'),
    count: integer('count').notNull(),
  },
  (t) => [
    // One row per day and thing counted, so a new count adds to it.
    unique('play_counts_day_signal_track_year_unique')
      .on(t.day, t.signal, t.track, t.year)
      .nullsNotDistinct(),
    check('play_counts_count_check', sql`${t.count} > 0`),
  ],
)

// Relations, for Drizzle's relational queries. They add no columns.

export const moviesRelations = relations(movies, ({ many }) => ({
  genres: many(movieGenres),
  credits: many(movieCredits),
  shortlistEntries: many(shortlistMovies),
}))

export const genresRelations = relations(genres, ({ many }) => ({
  movies: many(movieGenres),
  shortlists: many(shortlists),
}))

export const movieGenresRelations = relations(movieGenres, ({ one }) => ({
  movie: one(movies, { fields: [movieGenres.movieId], references: [movies.id] }),
  genre: one(genres, { fields: [movieGenres.genreId], references: [genres.id] }),
}))

export const peopleRelations = relations(people, ({ many }) => ({
  credits: many(movieCredits),
}))

export const movieCreditsRelations = relations(movieCredits, ({ one }) => ({
  movie: one(movies, { fields: [movieCredits.movieId], references: [movies.id] }),
  person: one(people, { fields: [movieCredits.personId], references: [people.id] }),
}))

export const shortlistsRelations = relations(shortlists, ({ one, many }) => ({
  genre: one(genres, { fields: [shortlists.genreId], references: [genres.id] }),
  movies: many(shortlistMovies),
}))

export const shortlistMoviesRelations = relations(shortlistMovies, ({ one }) => ({
  shortlist: one(shortlists, {
    fields: [shortlistMovies.shortlistId],
    references: [shortlists.id],
  }),
  movie: one(movies, { fields: [shortlistMovies.movieId], references: [movies.id] }),
}))

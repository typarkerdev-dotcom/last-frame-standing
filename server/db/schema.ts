// Drizzle schema for Last Frame Standing.
//
// The game reads data that a seed script loads ahead of time (TMDB movies and
// budgets, AI-written facts from Wikipedia). Players never write to these
// tables. See docs/data-model.md for the diagram and the reasoning.
// Drizzle docs: https://orm.drizzle.team/docs/sql-schema-declaration
import { relations, sql } from 'drizzle-orm'
import {
  bigint,
  boolean,
  check,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  real,
  smallint,
  text,
  timestamp,
  unique,
} from 'drizzle-orm/pg-core'

/** Where a piece of data came from. Every fact and budget points at one. */
export const sourceKind = pgEnum('source_kind', ['tmdb', 'wikipedia'])

/** Whether a movie has its post-pick facts yet. */
export const factStatus = pgEnum('fact_status', [
  'pending', // not generated yet
  'ready', // has one or more facts
  'none', // checked, and the article had nothing to write facts from
])

// ---------------------------------------------------------------------------
// Sources and credits
// ---------------------------------------------------------------------------

/**
 * A page that data was taken from, with the credit the app must show.
 * One Wikipedia article (at one revision) can back several facts.
 */
export const sources = pgTable(
  'sources',
  {
    id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
    kind: sourceKind('kind').notNull(),
    /** Link back to the page, shown next to the fact or budget. */
    url: text('url').notNull(),
    /** Page title, e.g. the Wikipedia article name. */
    title: text('title').notNull(),
    /** Exact credit line the app shows, e.g. "From Wikipedia, CC BY-SA 4.0". */
    creditText: text('credit_text').notNull(),
    /** License name, e.g. "CC BY-SA 4.0". Empty for TMDB, which has its own notice. */
    license: text('license'),
    /** Wikipedia revision id, so the credit points at the version that was read. */
    revisionId: bigint('revision_id', { mode: 'number' }),
    retrievedAt: timestamp('retrieved_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique('sources_url_revision_unique').on(t.url, t.revisionId).nullsNotDistinct()],
)

// ---------------------------------------------------------------------------
// Movies and genres
// ---------------------------------------------------------------------------

/**
 * One film. TMDB's id is unique, so re-running the loader updates a row
 * instead of adding a duplicate.
 */
export const movies = pgTable(
  'movies',
  {
    id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
    tmdbId: integer('tmdb_id').notNull().unique(),
    title: text('title').notNull(),
    /** The year the game files this film under. */
    releaseYear: smallint('release_year').notNull(),
    releaseDate: date('release_date', { mode: 'string' }),
    director: text('director'),
    /** TMDB poster path, e.g. "/abc123.jpg". The app adds the image base URL. */
    posterPath: text('poster_path'),
    /** TMDB vote count and average, kept so the shortlist rules can rank by them. */
    voteCount: integer('vote_count').notNull().default(0),
    voteAverage: real('vote_average'),
    /** Post-pick facts: pending until generated, none if the article had nothing usable. */
    factStatus: factStatus('fact_status').notNull().default('pending'),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('movies_release_year_idx').on(t.releaseYear),
    check('movies_release_year_check', sql`${t.releaseYear} between 1880 and 2100`),
    check('movies_vote_count_check', sql`${t.voteCount} >= 0`),
  ],
)

/** TMDB's genre list. `isTrack` marks the genres offered as genre tracks. */
export const genres = pgTable('genres', {
  /** TMDB's own genre id, which is stable. */
  id: integer('id').primaryKey(),
  name: text('name').notNull(),
  /** URL-safe name, e.g. "science-fiction". */
  slug: text('slug').notNull().unique(),
  isTrack: boolean('is_track').notNull().default(false),
})

/** Which genres each movie has (a film can have several). */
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

// ---------------------------------------------------------------------------
// Budgets
// ---------------------------------------------------------------------------

/**
 * A movie's production budget, at most one per movie.
 * A row with an empty amount means the loader checked and no budget is
 * reported. No row means it has not been checked yet. The app shows
 * "Budget not reported" in both cases. Zero is never stored.
 */
export const budgets = pgTable(
  'budgets',
  {
    movieId: integer('movie_id')
      .primaryKey()
      .references(() => movies.id, { onDelete: 'cascade' }),
    /** Whole US dollars, as reported (not adjusted for inflation). */
    amountUsd: bigint('amount_usd', { mode: 'number' }),
    sourceId: integer('source_id').references(() => sources.id),
    checkedAt: timestamp('checked_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check('budgets_amount_positive_check', sql`${t.amountUsd} is null or ${t.amountUsd} > 0`),
  ],
)

// ---------------------------------------------------------------------------
// Facts
// ---------------------------------------------------------------------------

/** A post-pick fact. Each one must point at the source it was written from. */
export const facts = pgTable(
  'facts',
  {
    id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
    movieId: integer('movie_id')
      .notNull()
      .references(() => movies.id, { onDelete: 'cascade' }),
    /** Display order, 1 first. */
    position: smallint('position').notNull(),
    body: text('body').notNull(),
    /** The source row holds the link and credit text, and it is required. */
    sourceId: integer('source_id')
      .notNull()
      .references(() => sources.id),
    /** Set when a person has checked this fact against the source. */
    checkedAt: timestamp('checked_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('facts_movie_position_unique').on(t.movieId, t.position),
    index('facts_source_idx').on(t.sourceId),
    check('facts_position_check', sql`${t.position} >= 1`),
  ],
)

// ---------------------------------------------------------------------------
// Shortlists
// ---------------------------------------------------------------------------

/**
 * The films offered for one year on one track. An empty genre means the
 * All Genres track. How films are picked, and how many, comes from the
 * shortlist rules; `ruleVersion` records which rule built the list so a
 * rule change can be rebuilt.
 */
export const shortlists = pgTable(
  'shortlists',
  {
    id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
    year: smallint('year').notNull(),
    /** Empty for All Genres, otherwise the genre track. */
    genreId: integer('genre_id').references(() => genres.id, { onDelete: 'cascade' }),
    /** Label for the rule that built this list, e.g. "v1-most-voted". */
    ruleVersion: text('rule_version').notNull(),
    builtAt: timestamp('built_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // One list per year and track. Its index also serves "load one year, one genre".
    unique('shortlists_year_genre_unique').on(t.year, t.genreId).nullsNotDistinct(),
    // Load a whole genre track across its years.
    index('shortlists_genre_year_idx').on(t.genreId, t.year),
  ],
)

/** The films on a shortlist, in the order they are shown. */
export const shortlistMovies = pgTable(
  'shortlist_movies',
  {
    shortlistId: integer('shortlist_id')
      .notNull()
      .references(() => shortlists.id, { onDelete: 'cascade' }),
    movieId: integer('movie_id')
      .notNull()
      .references(() => movies.id, { onDelete: 'cascade' }),
    position: smallint('position').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.shortlistId, t.movieId] }),
    unique('shortlist_movies_position_unique').on(t.shortlistId, t.position),
    index('shortlist_movies_movie_idx').on(t.movieId),
    check('shortlist_movies_position_check', sql`${t.position} >= 1`),
  ],
)

// ---------------------------------------------------------------------------
// Relations (for Drizzle's relational queries; they add no columns)
// ---------------------------------------------------------------------------

export const moviesRelations = relations(movies, ({ one, many }) => ({
  genres: many(movieGenres),
  budget: one(budgets, { fields: [movies.id], references: [budgets.movieId] }),
  facts: many(facts),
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

export const budgetsRelations = relations(budgets, ({ one }) => ({
  movie: one(movies, { fields: [budgets.movieId], references: [movies.id] }),
  source: one(sources, { fields: [budgets.sourceId], references: [sources.id] }),
}))

export const factsRelations = relations(facts, ({ one }) => ({
  movie: one(movies, { fields: [facts.movieId], references: [movies.id] }),
  source: one(sources, { fields: [facts.sourceId], references: [sources.id] }),
}))

export const sourcesRelations = relations(sources, ({ many }) => ({
  facts: many(facts),
  budgets: many(budgets),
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

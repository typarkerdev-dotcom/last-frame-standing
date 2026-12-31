import type { TmdbMovie, TmdbSource } from '../../../server/seed/tmdb'

/** A film that passes every shortlist rule. Override fields to break one. */
export function film(id: number, overrides: Partial<TmdbMovie> = {}): TmdbMovie {
  return {
    id,
    title: `Film ${id}`,
    release_date: '1980-06-01',
    poster_path: `/poster-${id}.jpg`,
    runtime: 100,
    vote_count: 1000,
    vote_average: 7,
    budget: 5_000_000,
    adult: false,
    video: false,
    genres: [{ id: 18, name: 'Drama' }],
    credits: { cast: [], crew: [{ id: 1000 + id, job: 'Director', name: `Director ${id}` }] },
    ...overrides,
  }
}

/** Stands in for TMDB: answers from a list of films, `pageSize` films to a page. */
export function fakeTmdb(films: TmdbMovie[], pageSize = 20): TmdbSource {
  return {
    async listGenres() {
      return [
        { id: 18, name: 'Drama' },
        { id: 27, name: 'Horror' },
        { id: 878, name: 'Science Fiction' },
      ]
    },
    async discover({ year, genreId, page }) {
      const matches = films
        .filter((f) => f.release_date.startsWith(String(year)))
        .filter((f) => genreId === null || f.genres.some((g) => g.id === genreId))
        .sort((a, b) => b.vote_count - a.vote_count)
      return {
        ids: matches.slice((page - 1) * pageSize, page * pageSize).map((f) => f.id),
        totalPages: Math.ceil(matches.length / pageSize),
      }
    },
    async getMovie(id) {
      const found = films.find((f) => f.id === id)
      if (!found) throw new Error(`No film ${id}`)
      return found
    },
  }
}

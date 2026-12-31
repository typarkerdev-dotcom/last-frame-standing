// The three TMDB calls the loader makes.
// Docs: https://developer.themoviedb.org/reference/discover-movie
import { rules } from './rules.ts'

export interface TmdbGenre {
  id: number
  name: string
}

/** The parts of TMDB's movie details (with credits) that the loader uses. */
export interface TmdbMovie {
  id: number
  title: string
  /** "YYYY-MM-DD", or empty when unknown. */
  release_date: string
  poster_path: string | null
  runtime: number | null
  vote_count: number
  vote_average: number
  /** Whole US dollars. TMDB sends 0 when it isn't known. */
  budget: number
  adult: boolean
  video: boolean
  genres: TmdbGenre[]
  /** `id` is the person's own TMDB id. The lowest `order` is billed first. */
  credits: {
    cast: { id: number; name: string; order: number }[]
    crew: { id: number; name: string; job: string }[]
  }
}

export interface TmdbSource {
  listGenres(): Promise<TmdbGenre[]>
  /** One page of a year's films, most votes first. An empty genre means every genre. */
  discover(query: {
    year: number
    genreId: number | null
    page: number
  }): Promise<{ ids: number[]; totalPages: number }>
  getMovie(id: number): Promise<TmdbMovie>
}

const MAX_TRIES = 4

export function createTmdbClient(
  token: string,
  {
    fetch = globalThis.fetch,
    wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)),
  } = {},
): TmdbSource {
  async function get<T>(path: string, params: Record<string, string>): Promise<T> {
    const url = `https://api.themoviedb.org/3${path}?${new URLSearchParams(params)}`
    for (let attempt = 1; ; attempt++) {
      const response = await fetch(url, { headers: { authorization: `Bearer ${token}` } })
      if (response.ok) return (await response.json()) as T

      const canRetry = response.status === 429 || response.status >= 500
      if (!canRetry || attempt === MAX_TRIES) {
        throw new Error(`TMDB answered ${response.status} for ${path}`)
      }
      await wait((Number(response.headers.get('retry-after')) || attempt) * 1000)
    }
  }

  return {
    async listGenres() {
      const { genres } = await get<{ genres: TmdbGenre[] }>('/genre/movie/list', { language: 'en' })
      return genres
    },
    async discover({ year, genreId, page }) {
      const body = await get<{ results: { id: number }[]; total_pages: number }>(
        '/discover/movie',
        {
          primary_release_year: String(year),
          ...(genreId !== null && { with_genres: String(genreId) }),
          sort_by: 'vote_count.desc',
          'vote_count.gte': String(rules.minVotes),
          'with_runtime.gte': String(rules.minRuntimeMinutes),
          include_adult: 'false',
          include_video: 'false',
          page: String(page),
        },
      )
      return { ids: body.results.map((film) => film.id), totalPages: body.total_pages }
    },
    getMovie: (id) =>
      get<TmdbMovie>(`/movie/${id}`, { language: 'en-US', append_to_response: 'credits' }),
  }
}

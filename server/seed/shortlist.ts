import { rules } from './rules.ts'
import type { TmdbMovie, TmdbSource } from './tmdb.ts'

export interface Shortlist {
  year: number
  /** Empty for All Genres. */
  genreId: number | null
  /** TMDB ids, best ranked first. */
  movieIds: number[]
}

export interface SeedData {
  /** Every film on at least one list, once each. */
  movies: TmdbMovie[]
  shortlists: Shortlist[]
  /** Years left out of a genre track because too few films qualify. */
  thin: { year: number; genreId: number; eligible: number }[]
}

/** Discover already filters most of this, but the full details are what gets stored. */
export function isEligible(movie: TmdbMovie, year: number): boolean {
  return (
    movie.release_date.startsWith(`${year}-`) &&
    movie.runtime !== null &&
    movie.runtime >= rules.minRuntimeMinutes &&
    movie.vote_count >= rules.minVotes &&
    Boolean(movie.poster_path) &&
    !movie.adult &&
    !movie.video &&
    !movie.genres.some((genre) => rules.excludedGenres.includes(genre.id))
  )
}

function byRank(a: TmdbMovie, b: TmdbMovie): number {
  return b.vote_count - a.vote_count || b.vote_average - a.vote_average || a.id - b.id
}

/** Works out the list for every year on every track. An empty track is All Genres. */
export async function buildShortlists(
  tmdb: TmdbSource,
  years: number[],
  tracks: (number | null)[],
): Promise<SeedData> {
  // A film is often on two tracks, so its details are fetched once.
  const details = new Map<number, TmdbMovie>()
  async function getMovie(id: number) {
    const movie = details.get(id) ?? (await tmdb.getMovie(id))
    details.set(id, movie)
    return movie
  }

  async function topFilms(year: number, genreId: number | null) {
    const eligible: TmdbMovie[] = []
    for (let page = 1, totalPages = 1; page <= totalPages; page++) {
      const result = await tmdb.discover({ year, genreId, page })
      totalPages = result.totalPages
      for (const id of result.ids) {
        const movie = await getMovie(id)
        // Read past the last place until the votes drop, so a tie for it is
        // settled by the rules and not by the order TMDB sent.
        const last = eligible[rules.listSize - 1]
        if (last && movie.vote_count < last.vote_count) return eligible
        if (isEligible(movie, year) && !eligible.includes(movie)) eligible.push(movie)
      }
    }
    return eligible
  }

  const listed = new Map<number, TmdbMovie>()
  const shortlists: Shortlist[] = []
  const thin: SeedData['thin'] = []
  for (const genreId of tracks) {
    for (const year of years) {
      const films = (await topFilms(year, genreId)).sort(byRank).slice(0, rules.listSize)
      if (films.length < rules.minListSize) {
        if (genreId === null) {
          throw new Error(
            `All Genres has only ${films.length} films for ${year}. Nothing was saved.`,
          )
        }
        thin.push({ year, genreId, eligible: films.length })
        continue
      }
      shortlists.push({ year, genreId, movieIds: films.map((film) => film.id) })
      for (const film of films) listed.set(film.id, film)
    }
  }
  return { movies: [...listed.values()], shortlists, thin }
}

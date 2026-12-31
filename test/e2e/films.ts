import type { SeedData } from '../../server/seed/shortlist.ts'

// The made-up films the browser tests play with, so they never need TMDB. They
// leave gaps on purpose: a run from 1988 has two full decades, one decade with a
// single year (2001) and one more (2010) to skip.
export const YEARS = [1988, 1989, 1990, 1991, 1992, 1993, 2001, 2010]

/** Every year has one film of each name, such as "Harbor 1988". */
const NAMES = ['Harbor', 'Lantern', 'Comet', 'Orchard', 'Signal']

export const GENRES = [
  { id: 18, name: 'Drama' },
  { id: 27, name: 'Horror' },
]

const HORROR_YEARS = [1990, 1992]

/** Harbor has someone in every role, and more actors than the film card shows. */
const FULL_CREDITS = {
  cast: ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'].map((n, i) => ({
    id: 100 + i,
    name: `Actor ${n}`,
    order: i,
  })),
  crew: [
    { id: 1, job: 'Director', name: 'Harbor Director' },
    { id: 1, job: 'Writer', name: 'Harbor Director' },
    { id: 11, job: 'Screenplay', name: 'Harbor Writer' },
    { id: 12, job: 'Director of Photography', name: 'Harbor Cinematographer' },
    { id: 13, job: 'Original Music Composer', name: 'Harbor Composer' },
    { id: 14, job: 'Editor', name: 'Harbor Editor' },
  ],
}

/** Harbor's director acts in Lantern, so those two share someone with different jobs. */
const LANTERN_CAST = [{ id: 1, name: 'Harbor Director', order: 0 }]

/** The rest have only a director, and Orchard has nobody at all. */
const crewOf = (name: string, i: number) =>
  name === 'Orchard' ? [] : [{ id: i + 1, job: 'Director', name: `${name} Director` }]

const movies: SeedData['movies'] = YEARS.flatMap((year) =>
  NAMES.map((name, i) => ({
    id: year * 10 + i,
    title: `${name} ${year}`,
    release_date: `${year}-06-01`,
    // Orchard has no poster or director, and Signal has no budget (TMDB sends 0).
    poster_path: name === 'Orchard' ? null : `/${name.toLowerCase()}-${year}.jpg`,
    runtime: 100,
    vote_count: 1000 - i,
    vote_average: 7,
    budget: name === 'Signal' ? 0 : 5_000_000,
    adult: false,
    video: false,
    genres: GENRES,
    credits:
      name === 'Harbor'
        ? FULL_CREDITS
        : { cast: name === 'Lantern' ? LANTERN_CAST : [], crew: crewOf(name, i) },
  })),
)

const listFor = (year: number, genreId: number | null) => ({
  year,
  genreId,
  movieIds: NAMES.map((_, i) => year * 10 + i),
})

export const seed: SeedData = {
  movies,
  shortlists: [
    ...YEARS.map((year) => listFor(year, null)),
    ...HORROR_YEARS.map((year) => listFor(year, 27)),
  ],
  thin: [],
}

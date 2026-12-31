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
    credits: {
      cast: [],
      crew: name === 'Orchard' ? [] : [{ id: i + 1, job: 'Director', name: `${name} Director` }],
    },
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

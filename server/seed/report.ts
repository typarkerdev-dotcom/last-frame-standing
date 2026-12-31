import { creditRoles } from '../db/schema.ts'
import { creditsOf } from './credits.ts'
import { rules } from './rules.ts'
import type { SeedData } from './shortlist.ts'
import type { TmdbGenre } from './tmdb.ts'

/** A Markdown summary of a load, for the log and the GitHub Actions run page. */
export function describeLoad(genres: TmdbGenre[], { movies, shortlists, thin }: SeedData): string {
  const titles = new Map(movies.map((movie) => [movie.id, movie.title]))
  const noBudget = movies.filter((movie) => !movie.budget).length
  const lines = [
    '## Film load',
    '',
    `${movies.length} films on ${shortlists.length} lists. ` +
      `${noBudget} ${noBudget === 1 ? 'film has' : 'films have'} no reported budget.`,
  ]

  lines.push('', '### Cast and crew', '')
  const roles = new Map(movies.map((m) => [m, new Set(creditsOf(m).map(({ role }) => role))]))
  for (const role of creditRoles) {
    const missing = movies.filter((movie) => !roles.get(movie)!.has(role))
    lines.push(
      `- ${role[0]!.toUpperCase()}${role.slice(1)}: ` +
        `${movies.length - missing.length} of ${movies.length} films` +
        (missing.length ? ` (missing: ${missing.map((movie) => movie.title).join(', ')})` : ''),
    )
  }

  for (const genreId of [null, ...rules.genreTracks]) {
    const name = genreId === null ? 'All Genres' : genres.find((g) => g.id === genreId)?.name
    const lists = shortlists.filter((list) => list.genreId === genreId)
    const missing = thin.filter((year) => year.genreId === genreId)
    const years = lists.length + missing.length

    lines.push('', `### ${name}`, '')
    if (missing.length === 0) {
      lines.push(`${name}: no years left out`)
    } else {
      const each = missing.map(({ year, eligible }) => `${year} has ${eligible} films`)
      lines.push(`${name}: ${missing.length} of ${years} years left out (${each.join(', ')})`)
    }
    if (missing.length * 10 > years) {
      lines.push('', 'More than 1 in 10 years are thin, so the rules say to swap this genre.')
    }
    lines.push('')
    for (const { year, movieIds } of lists) {
      lines.push(`- ${year}: ${movieIds.map((id) => titles.get(id)).join(', ')}`)
    }
  }
  return lines.join('\n')
}

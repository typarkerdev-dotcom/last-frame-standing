import type { CreditRole } from '../db/schema.ts'
import type { TmdbMovie } from './tmdb.ts'

/** The TMDB jobs that count for each crew role. */
const jobs: Record<Exclude<CreditRole, 'cast'>, string[]> = {
  director: ['Director'],
  writer: ['Writer', 'Screenplay'],
  cinematographer: ['Director of Photography'],
  composer: ['Original Music Composer'],
  editor: ['Editor'],
}

/** How many of a film's cast to keep, top-billed first. */
const CAST_SIZE = 10

export interface Credit {
  role: CreditRole
  person: { id: number; name: string }
  /** 1 is first. For cast it's the billing order. */
  position: number
}

/** The people to store for a film. A role TMDB has nobody for is left out. */
export function creditsOf({ credits }: TmdbMovie): Credit[] {
  const cast = [...credits.cast].sort((a, b) => a.order - b.order)
  return [
    ...Object.entries(jobs).flatMap(([role, names]) =>
      inRole(
        role as CreditRole,
        credits.crew.filter(({ job }) => names.includes(job)),
      ),
    ),
    ...inRole('cast', cast).slice(0, CAST_SIZE),
  ]
}

/** TMDB lists someone twice for two jobs or two characters, so each person counts once. */
function inRole(role: CreditRole, listed: Credit['person'][]): Credit[] {
  const people = new Map(listed.map(({ id, name }) => [id, { id, name }]))
  return [...people.values()].map((person, index) => ({ role, person, position: index + 1 }))
}

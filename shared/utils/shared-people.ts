// The people a run's kept films have in common, for the end-of-run screen. Worked out
// from the stored credits alone.
import type { Credit } from './cast-and-crew.ts'

/** Editors are left out, as on the film card. */
export type SharedRole = Exclude<Credit['role'], 'editor'>

/** One person's part in one film. Someone with two roles in a film has two. */
export interface SharedCredit {
  personId: number
  name: string
  filmId: number
  role: SharedRole
  /** Place in the role's billing order, from 1. */
  position: number
}

export interface SharedPerson {
  id: number
  name: string
  films: { id: number; roles: SharedRole[] }[]
}

/** How many people the screen shows. Most runs share far more than that. */
export const PEOPLE_SHOWN = 3

/** The roles in the order they're named, with the word for one person. */
const ROLES: Record<SharedRole, string> = {
  director: 'Director',
  writer: 'Writer',
  composer: 'Composer',
  cinematographer: 'Cinematographer',
  cast: 'Actor',
}
const ROLE_ORDER = Object.keys(ROLES) as SharedRole[]

const inOrder = (roles: Iterable<SharedRole>) => {
  const has = new Set(roles)
  return ROLE_ORDER.filter((role) => has.has(role))
}

/** How well known a part makes someone, to settle ties between people with as many films. */
function weight({ role, position }: SharedCredit): number {
  if (role === 'cast') return position <= 3 ? 5 : 1
  return { director: 6, composer: 4, writer: 3, cinematographer: 2 }[role]
}

/**
 * The strongest matches among people credited on two or more films, strongest first: the
 * most films, then the bigger parts, then by name. A trilogy shares its whole cast and
 * crew, so someone whose films are all covered by the people above is passed over while
 * others are left.
 */
export function strongestShared(credits: SharedCredit[], limit = PEOPLE_SHOWN): SharedPerson[] {
  const people = new Map<number, { name: string; films: Map<number, SharedCredit[]> }>()
  for (const credit of credits) {
    const person = people.get(credit.personId) ?? { name: credit.name, films: new Map() }
    person.films.set(credit.filmId, [...(person.films.get(credit.filmId) ?? []), credit])
    people.set(credit.personId, person)
  }

  const ranked = [...people]
    .filter(([, { films }]) => films.size > 1)
    .map(([id, { name, films }]) => ({
      id,
      name,
      films: [...films].map(([id, parts]) => ({ id, roles: inOrder(parts.map((p) => p.role)) })),
      score: [...films.values()].reduce((sum, parts) => sum + Math.max(...parts.map(weight)), 0),
    }))
    .sort(
      (a, b) =>
        b.films.length - a.films.length ||
        b.score - a.score ||
        a.name.localeCompare(b.name, 'en') ||
        a.id - b.id,
    )

  const covered = new Set<number>()
  const fresh = ranked.filter(({ films }) => {
    const adds = films.some(({ id }) => !covered.has(id))
    if (adds) for (const { id } of films) covered.add(id)
    return adds
  })
  const rest = ranked.filter((person) => !fresh.includes(person))
  const chosen = new Set([...fresh, ...rest].slice(0, limit))
  return ranked
    .filter((person) => chosen.has(person))
    .map(({ id, name, films }) => ({ id, name, films }))
}

/** Roles as words, such as "Director, writer and actor". */
export function roleNames(roles: SharedRole[]): string {
  const [first, ...rest] = roles.map((role, i) => (i > 0 ? ROLES[role].toLowerCase() : ROLES[role]))
  const last = rest.pop()
  return last ? `${[first, ...rest].join(', ')} and ${last}` : first!
}

/** Everything someone did across their films, and whether it differs from film to film. */
export function rolesAcross({ films }: SharedPerson): { roles: SharedRole[]; differ: boolean } {
  return {
    roles: inOrder(films.flatMap((film) => film.roles)),
    differ: new Set(films.map((film) => film.roles.join())).size > 1,
  }
}

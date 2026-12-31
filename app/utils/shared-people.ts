import type { Film } from '#shared/utils/run'
import type { SharedPerson } from '#shared/utils/shared-people'

/** The last answer asked for, so the bracket can load it ahead of the end-of-run screen. */
let latest: { url: string; people: Promise<SharedPerson[]> } | undefined

/** The people these films share, strongest match first. A failure is forgotten, so the next call asks again. */
export function loadSharedPeople(films: Film[]): Promise<SharedPerson[]> {
  // One film can't share anyone.
  if (films.length < 2) return Promise.resolve([])
  const url = `/api/shared-people?films=${films.map(({ id }) => id).join()}`
  if (latest?.url === url) return latest.people
  const people = $fetch<SharedPerson[]>(url, { timeout: LOAD_TIMEOUT_MS })
  latest = { url, people }
  people.catch(() => {
    if (latest?.people === people) latest = undefined
  })
  return people
}

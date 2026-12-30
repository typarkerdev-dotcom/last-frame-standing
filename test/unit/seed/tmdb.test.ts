import { describe, expect, it } from 'vitest'
import { createTmdbClient } from '../../../server/seed/tmdb'

/** Answers each request with the next response, and records what was asked. */
function stubFetch(responses: Response[]) {
  const requests: { url: URL; authorization: string | null }[] = []
  const fetch = async (input: string | URL | Request, init?: RequestInit) => {
    requests.push({
      url: new URL(String(input)),
      authorization: new Headers(init?.headers).get('authorization'),
    })
    return responses.shift()!
  }
  return { fetch, requests }
}

const noWait = async () => {}

describe('createTmdbClient', () => {
  it('asks discover for one year and genre by vote count, with the token in a header', async () => {
    const { fetch, requests } = stubFetch([
      Response.json({ results: [{ id: 7 }, { id: 8 }], total_pages: 3 }),
    ])
    const tmdb = createTmdbClient('secret-token', { fetch, wait: noWait })

    expect(await tmdb.discover({ year: 1980, genreId: 27, page: 2 })).toEqual({
      ids: [7, 8],
      totalPages: 3,
    })
    const { url, authorization } = requests[0]!
    expect(url.pathname).toBe('/3/discover/movie')
    expect(Object.fromEntries(url.searchParams)).toEqual({
      primary_release_year: '1980',
      with_genres: '27',
      sort_by: 'vote_count.desc',
      'vote_count.gte': '100',
      'with_runtime.gte': '40',
      include_adult: 'false',
      include_video: 'false',
      page: '2',
    })
    expect(authorization).toBe('Bearer secret-token')
    expect(url.href).not.toContain('secret-token')
  })

  it('sends no genre for All Genres', async () => {
    const { fetch, requests } = stubFetch([Response.json({ results: [], total_pages: 0 })])
    await createTmdbClient('t', { fetch, wait: noWait }).discover({
      year: 1980,
      genreId: null,
      page: 1,
    })
    expect(requests[0]!.url.searchParams.has('with_genres')).toBe(false)
  })

  it('waits as long as TMDB asks, then tries again', async () => {
    const waits: number[] = []
    const { fetch } = stubFetch([
      new Response('', { status: 429, headers: { 'retry-after': '3' } }),
      Response.json({ genres: [{ id: 27, name: 'Horror' }] }),
    ])
    const wait = async (ms: number) => void waits.push(ms)
    expect(await createTmdbClient('t', { fetch, wait }).listGenres()).toEqual([
      { id: 27, name: 'Horror' },
    ])
    expect(waits).toEqual([3000])
  })

  it('gives up at once on a refused token, without printing it', async () => {
    const { fetch, requests } = stubFetch([new Response('', { status: 401 })])
    const error = await createTmdbClient('secret-token', { fetch, wait: noWait })
      .getMovie(1)
      .catch((e: Error) => e)
    expect(String(error)).toMatch(/401.*\/movie\/1/)
    expect(String(error)).not.toContain('secret-token')
    expect(requests).toHaveLength(1)
  })

  it('gives up after repeated server errors', async () => {
    const { fetch, requests } = stubFetch(
      Array.from({ length: 10 }, () => new Response('', { status: 503 })),
    )
    await expect(createTmdbClient('t', { fetch, wait: noWait }).listGenres()).rejects.toThrow(/503/)
    expect(requests).toHaveLength(4)
  })
})

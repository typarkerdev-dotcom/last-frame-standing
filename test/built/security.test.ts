import { spawn, type ChildProcess } from 'node:child_process'
import { globSync, readFileSync } from 'node:fs'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

// These run against the production build (npm run test:built), because Nuxt adds the
// headers and the nonces only when the real server answers.
const PORT = 4319
const SITE = `http://localhost:${PORT}`
const LIMIT = 30

let server: ChildProcess
beforeAll(async () => {
  server = spawn('node', ['.output/server/index.mjs'], {
    env: {
      ...process.env,
      PORT: String(PORT),
      NUXT_REQUESTS_PER_MINUTE: String(LIMIT),
      NUXT_DATABASE_URL: '',
    },
    stdio: 'ignore',
  })
  await vi.waitFor(async () => expect((await get('/api/health')).status).toBe(200), 10_000)
})
afterAll(() => {
  server.kill()
})

// Each test is its own visitor, so one test's requests don't use up another's limit.
let visitor = 'setup'
const get = (path: string, headers = {}) =>
  fetch(SITE + path, { headers: { 'x-forwarded-for': visitor, ...headers } })

describe('security headers', () => {
  it.each([
    '/',
    '/play',
    '/credits',
    '/no-such-page',
    '/api/health',
    '/api/tracks',
    '/tmdb-logo.svg',
  ])('come with %s', async (path) => {
    visitor = path
    const { headers } = await get(path, { accept: 'text/html' })
    expect(headers.get('strict-transport-security')).toMatch(/max-age=\d{8}/)
    expect(headers.get('x-content-type-options')).toBe('nosniff')
    expect(headers.get('x-frame-options')).toBe('DENY')
    expect(headers.get('referrer-policy')).toBeTruthy()
    expect(headers.get('x-powered-by')).toBeNull()
  })

  it.each(['/', '/play', '/no-such-page'])(
    'let every script on %s run, and no other',
    async (path) => {
      visitor = `scripts ${path}`
      const page = await get(path, { accept: 'text/html' })
      const policy = page.headers.get('content-security-policy')!
      const nonce = policy.match(/'nonce-([^']+)'/)?.[1]
      expect(nonce).toBeTruthy()
      expect(policy).not.toMatch(/script-src[^;]*unsafe/)

      const scripts = (await page.text()).match(/<script[^>]*>/g)!
      expect(scripts.length).toBeGreaterThan(0)
      for (const script of scripts) expect(script).toContain(`nonce="${nonce}"`)

      const again = await get(path, { accept: 'text/html' })
      expect(again.headers.get('content-security-policy')).not.toContain(nonce)
    },
  )
})

describe('rate limit', () => {
  it('stops a visitor who asks too often, and nobody else', async () => {
    visitor = 'busy'
    const statuses = []
    for (let i = 0; i < LIMIT + 1; i++) statuses.push((await get('/api/health')).status)
    expect(statuses.slice(0, LIMIT).every((status) => status === 200)).toBe(true)
    expect(statuses.at(-1)).toBe(429)
    expect((await get('/')).headers.get('retry-after')).toMatch(/^\d+$/)

    visitor = 'someone else'
    expect((await get('/api/health')).status).toBe(200)
  })
})

it('turns away tracks and years that cannot exist', async () => {
  visitor = 'odd addresses'
  // There's no database here, so reaching it would be a 500.
  for (const path of ['horror/12', 'horror/9999', "x'%20or%201=1/1994", `${'a'.repeat(51)}/1994`]) {
    expect((await get(`/api/shortlists/${path}`)).status, path).toBe(404)
  }
  for (const id of ['0', '-1', '1.5', 'x', "1'%20or%201=1", '9'.repeat(10)]) {
    expect((await get(`/api/films/${id}/credits`)).status, id).toBe(404)
  }
  for (const films of ['', 'x', '0', '1,,2', '1,2,', "1'%20or%201=1", Array(101).fill(1).join()]) {
    expect((await get(`/api/shared-people?films=${films}`)).status, films).toBe(400)
  }
  expect((await get('/api/shared-people?films=1&films=2')).status).toBe(400)
})

describe('play counts', () => {
  const send = (body: unknown, headers = {}) =>
    fetch(`${SITE}/api/counts`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-forwarded-for': 'counts', ...headers },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    })
  const counts = [{ signal: 'run-started' }]

  // There's no database here, so a request that gets through is a 500.
  it('come only from the game', async () => {
    expect((await send({ counts }, { 'sec-fetch-site': 'cross-site' })).status).toBe(403)
    expect((await send({ counts }, { 'sec-fetch-site': 'same-origin' })).status).toBe(500)
  })

  it('are refused when they make no sense', async () => {
    for (const body of ['not json', {}, { counts: [{ signal: 'made-up' }] }]) {
      expect((await send(body)).status, JSON.stringify(body)).toBe(400)
    }
    visitor = 'odd period'
    expect((await get('/api/numbers?period=1%20or%201=1')).status).toBe(400)
  })
})

it('keeps server settings out of the files the browser gets', () => {
  const files = globSync('.output/public/**/*.{js,css,html,json,map}')
  expect(files.length).toBeGreaterThan(0)
  const secrets = [process.env.NUXT_DATABASE_URL, process.env.TMDB_TOKEN].filter(
    Boolean,
  ) as string[]
  for (const file of files) {
    const text = readFileSync(file, 'utf8')
    expect(text, file).not.toMatch(/databaseUrl|DATABASE_URL|TMDB_TOKEN|postgres(ql)?:\/\//)
    for (const secret of secrets) expect(text.includes(secret), file).toBe(false)
  }
})

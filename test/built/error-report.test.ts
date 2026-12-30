import { spawn, type ChildProcess } from 'node:child_process'
import { createServer, type Server } from 'node:http'
import { gunzipSync } from 'node:zlib'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'

// The production build, reporting to a stand-in for Sentry.
const PORT = 4329
const SENTRY_PORT = 4330
const SITE = `http://localhost:${PORT}`

const reports: string[] = []
let sentry: Server
let app: ChildProcess

beforeAll(async () => {
  sentry = createServer(async (request, response) => {
    const parts: Buffer[] = []
    for await (const part of request) parts.push(part as Buffer)
    const body = Buffer.concat(parts)
    reports.push((request.headers['content-encoding'] ? gunzipSync(body) : body).toString())
    response.end('{}')
  }).listen(SENTRY_PORT)
  app = spawn('node', ['.output/server/index.mjs'], {
    env: {
      ...process.env,
      PORT: String(PORT),
      NUXT_PUBLIC_SENTRY_DSN: `http://key@127.0.0.1:${SENTRY_PORT}/1`,
      // Nothing listens there, so every query fails.
      NUXT_DATABASE_URL: 'postgres://dbowner:hunter2@127.0.0.1:9/films',
    },
    stdio: 'ignore',
  })
  await vi.waitFor(async () => expect((await fetch(`${SITE}/api/health`)).ok).toBe(true), 10_000)
})
afterAll(() => {
  app.kill()
  sentry.close()
})

const visit = (path: string) =>
  fetch(SITE + path, {
    headers: { 'x-forwarded-for': '203.0.113.7', cookie: 'who=player-1', 'user-agent': 'Tester/9' },
  })

it('reports a server error, with no player, password or database address', async () => {
  expect((await visit('/api/tracks?who=player-1')).status).toBe(500)
  await vi.waitFor(() => expect(reports.join()).toContain('"exception"'), 5000)

  const report = reports.join('\n')
  expect(report).toContain('GET /api/tracks')
  expect(report).toMatch(/"timestamp"/)
  expect(report).not.toMatch(
    /203\.0\.113|player-1|Tester\/9|dbowner|hunter2|127\.0\.0\.1:9\b|server_name/,
  )
})

it('says so when the database is out of reach', async () => {
  expect((await visit('/api/health/database')).status).toBe(500)
})

it('stays quiet about addresses that do not exist', async () => {
  expect((await visit('/api/shortlists/horror/12')).status).toBe(404)
  expect((await visit('/no-such-page')).status).toBe(404)
  await new Promise((resolve) => setTimeout(resolve, 1000))
  expect(reports.join()).not.toMatch(/horror\/12|no-such-page/)
})

it('lets the page send reports to Sentry', async () => {
  const policy = (await visit('/credits')).headers.get('content-security-policy')
  expect(policy).toContain(`connect-src 'self' http://127.0.0.1:${SENTRY_PORT};`)
})

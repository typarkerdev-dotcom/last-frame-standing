import type { ErrorEvent } from '@sentry/nuxt'
import { describe, expect, it } from 'vitest'
import { cleanReport, hideSecrets, reportOrigin } from '../../shared/utils/error-report'

describe('hideSecrets', () => {
  it.each([
    ['connect postgres://owner:pw@ep-a-1.us-east-1.aws.neon.tech/db?sslmode=require failed'],
    ['connect postgresql://ep-a-1.neon.tech/db failed'],
    ['getaddrinfo ENOTFOUND ep-a-1-pooler.us-east-1.aws.neon.tech'],
    ['password npg_AbC123xyz was refused'],
    ['401 for Bearer abc.def-ghi'],
    ['bad token eyJhbGciOi.eyJzdWIiOi.c2lnbmF0dXJl'],
    ['sent by someone@example.com'],
    ['connect ECONNREFUSED 203.0.113.7:5432'],
    ['connect ECONNREFUSED 2001:db8:0:1:1:1:1:1'],
    ['connect ECONNREFUSED fe80::1ff:fe23:4567:890a'],
  ])('cleans "%s"', (text) => {
    expect(hideSecrets(text)).not.toMatch(
      /owner|pw|ep-a|npg_|abc\.def|eyJ|someone|203\.0|2001:|fe80|4567/,
    )
  })

  it('leaves ordinary messages alone', () => {
    for (const text of [
      "Cannot read properties of undefined (reading 'films')",
      'Failed at 12:30:45 on 2026-12-30 in version 4.7.1',
      'Failed query: select "year" from "shortlists" where "year" = $1',
    ]) {
      expect(hideSecrets(text)).toBe(text)
    }
  })
})

describe('cleanReport', () => {
  const event = {
    type: undefined,
    event_id: 'e1',
    timestamp: 1,
    release: 'abc123',
    environment: 'production',
    transaction: 'GET /api/numbers?period=30',
    server_name: 'host-1',
    user: { id: 'player-1', ip_address: '203.0.113.7', email: 'someone@example.com' },
    extra: { url: 'postgres://owner:pw@db/x' },
    breadcrumbs: [{ category: 'ui.click', message: 'button' }],
    request: {
      url: 'https://www.tylerparkerdev.com/last-frame-standing/play?name=someone#top',
      method: 'GET',
      cookies: { a: 'b' },
      headers: { 'x-forwarded-for': '203.0.113.7' },
      query_string: 'name=someone',
      data: 'body',
    },
    contexts: { browser: { name: 'Safari' }, device: { model: 'x' }, culture: { timezone: 'z' } },
    exception: {
      values: [
        {
          type: 'Error',
          value: 'connect ECONNREFUSED 203.0.113.7:5432',
          stacktrace: { frames: [{ filename: 'a.js', lineno: 3, vars: { secret: 'hunter2' } }] },
        },
      ],
    },
  } as unknown as ErrorEvent

  it('keeps the error, the page, the time and the version', () => {
    expect(cleanReport(event)).toMatchObject({
      event_id: 'e1',
      timestamp: 1,
      release: 'abc123',
      environment: 'production',
      transaction: 'GET /api/numbers',
      request: { url: 'https://www.tylerparkerdev.com/last-frame-standing/play', method: 'GET' },
      contexts: { browser: { name: 'Safari' } },
      exception: { values: [{ stacktrace: { frames: [{ filename: 'a.js', lineno: 3 }] } }] },
    })
  })

  it('keeps nothing about the player or the server', () => {
    expect(JSON.stringify(cleanReport(event))).not.toMatch(
      /someone|player-1|203\.0|host-1|postgres|owner|hunter2|ui\.click|cookies|headers|body|model|timezone/,
    )
  })
})

describe('reportOrigin', () => {
  it('is the host in the DSN, without its key', () => {
    expect(reportOrigin('https://key@o1.ingest.us.sentry.io/2')).toBe(
      'https://o1.ingest.us.sentry.io',
    )
  })

  it('is missing when reporting is off', () => {
    expect(reportOrigin('')).toBeUndefined()
    expect(reportOrigin(undefined)).toBeUndefined()
    expect(reportOrigin('not an address')).toBeUndefined()
  })
})

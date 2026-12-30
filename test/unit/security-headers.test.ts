import { describe, expect, it } from 'vitest'
import { addNonce, pagePolicy, securityHeaders } from '../../server/utils/security-headers'

describe('pagePolicy', () => {
  it('runs only our own scripts and ones with the nonce', () => {
    const policy = pagePolicy('abc')
    expect(policy).toContain("default-src 'none'")
    expect(policy).toContain("script-src 'self' 'nonce-abc';")
    expect(policy).toContain("frame-ancestors 'none'")
  })

  it('lets posters load from TMDB', () => {
    expect(pagePolicy('abc')).toContain("img-src 'self' https://image.tmdb.org;")
  })

  it('lets error reports go out only when they have somewhere to go', () => {
    expect(pagePolicy('abc')).toContain("connect-src 'self';")
    expect(pagePolicy('abc', { reportsTo: 'https://o1.ingest.us.sentry.io' })).toContain(
      "connect-src 'self' https://o1.ingest.us.sentry.io;",
    )
  })

  it('allows the Vercel toolbar only when asked', () => {
    expect(pagePolicy('abc')).not.toContain('vercel')
    expect(pagePolicy('abc', { vercelToolbar: true })).toContain('frame-src https://vercel.live')
  })
})

describe('addNonce', () => {
  it('marks every script tag and nothing else', () => {
    expect(addNonce('<script>1</script><script type="module"></script><style></style>', 'n')).toBe(
      '<script nonce="n">1</script><script nonce="n" type="module"></script><style></style>',
    )
  })
})

it('asks browsers for HTTPS for at least a year', () => {
  const [, seconds] = securityHeaders['strict-transport-security'].match(/max-age=(\d+)/)!
  expect(Number(seconds)).toBeGreaterThanOrEqual(365 * 24 * 60 * 60)
})

let limiter: ReturnType<typeof createRateLimiter> | undefined

/**
 * Limits how often one address can ask the server for a page or API answer. The start
 * page reads the database too, so limiting only `/api` would leave a way around.
 *
 * The counts live in this server's memory. Vercel can run several copies, so the real
 * limit can be a few times higher. See docs/security.md.
 */
export default defineEventHandler((event) => {
  // Vercel sets x-forwarded-for itself, so a visitor can't fake it there.
  const address = getRequestIP(event, { xForwardedFor: true })
  // A page reading our own API while it's drawn has no address, and was counted already.
  if (!address) return

  limiter ??= createRateLimiter({
    limit: Number(useRuntimeConfig(event).requestsPerMinute),
    windowMs: 60_000,
  })
  const wait = limiter.hit(address)
  if (wait === 0) return

  setResponseStatus(event, 429)
  setHeader(event, 'retry-after', wait)
  setHeader(event, 'cache-control', 'no-store')
  return { statusCode: 429, message: 'Too many requests. Try again in a minute.' }
})

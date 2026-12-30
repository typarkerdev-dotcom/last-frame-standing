/** Visitors remembered at once, so a flood of addresses can't use up the memory. */
const MAX_VISITORS = 10_000

/**
 * Counts each visitor's requests in fixed windows. `hit` returns 0 while the visitor
 * is within the limit, or the seconds to wait once they're over it.
 */
export function createRateLimiter({ limit, windowMs }: { limit: number; windowMs: number }) {
  const visitors = new Map<string, { count: number; endsAt: number }>()

  return {
    hit(visitor: string, now = Date.now()): number {
      let current = visitors.get(visitor)
      if (!current || current.endsAt <= now) {
        // Delete first, so the map stays in order of when each window ends.
        visitors.delete(visitor)
        for (const [key, { endsAt }] of visitors) {
          if (endsAt > now && visitors.size < MAX_VISITORS) break
          visitors.delete(key)
        }
        current = { count: 0, endsAt: now + windowMs }
        visitors.set(visitor, current)
      }
      current.count += 1
      return current.count > limit ? Math.ceil((current.endsAt - now) / 1000) : 0
    },
  }
}

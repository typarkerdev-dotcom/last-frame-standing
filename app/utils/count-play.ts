import { MAX_COUNTS, type PlayCount } from '#shared/utils/signals'

/** Counts wait this long for more, so a fast player sends few requests. */
const SEND_AFTER_MS = 10_000

const waiting: PlayCount[] = []
let timer: ReturnType<typeof setTimeout> | undefined

/** Adds to the play counts, with nothing about the player. See shared/utils/signals.ts. */
export function countPlay(count: PlayCount) {
  waiting.push(count)
  timer ??= setTimeout(sendCounts, SEND_AFTER_MS)
}

/** Sends what's waiting. If that fails the counts are lost, and the game carries on. */
export function sendCounts() {
  clearTimeout(timer)
  timer = undefined
  const counts = waiting.splice(0, MAX_COUNTS)
  if (counts.length === 0) return
  // `keepalive` lets it finish after the page has gone.
  $fetch('/api/counts', { method: 'POST', body: { counts }, keepalive: true, retry: 0 }).catch(
    () => {},
  )
}

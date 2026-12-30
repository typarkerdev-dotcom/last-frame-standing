/** Longer than a double tap, shorter than anyone takes to choose. */
const PAUSE_MS = 500

/**
 * Stops one double tap from counting as two moves. Each move puts a new button
 * under the player's finger, so the second tap would press that one too.
 * `accept()` is false for a short pause after each accepted tap, and after the
 * guard is made.
 */
export function createTapGuard(now: () => number = () => performance.now()) {
  let last = now()
  return {
    accept(): boolean {
      if (now() - last < PAUSE_MS) return false
      last = now()
      return true
    },
  }
}

/** Longer than a double tap, shorter than anyone takes to choose. */
const PAUSE_MS = 500

export interface TapGuard {
  pause(): void
  accept(): boolean
}

/**
 * Stops one double tap from counting as two moves. Each move puts something new
 * under the player's finger, so the second tap would press that too. `accept()`
 * is false for a short pause after each accepted tap, after the guard is made, and
 * after `pause()`, for a screen that changes by itself.
 */
export function createTapGuard(now: () => number = () => performance.now()): TapGuard {
  let last = now()
  return {
    pause(): void {
      last = now()
    },
    accept(): boolean {
      if (now() - last < PAUSE_MS) return false
      last = now()
      return true
    },
  }
}

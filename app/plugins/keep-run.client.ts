import { loadRun, saveRun } from '#shared/utils/saved-run'

const KEY = 'last-frame-standing:run'

/**
 * Keeps the run through a refresh or a closed tab. It's saved twice: for this tab,
 * so a refresh never brings up a run from another tab, and for the browser, so the
 * latest run is there after the tab is gone.
 */
const stores = [() => sessionStorage, () => localStorage]

/** Storage can be blocked or full. The game still plays, but the run may not be saved. */
function attempt<T>(use: () => T): T | undefined {
  try {
    return use()
  } catch {
    return undefined
  }
}

export default defineNuxtPlugin(() => {
  const run = useRun()
  const lost = useRunLost()

  for (const store of stores) {
    const saved = attempt(() => store().getItem(KEY))
    if (!saved) continue
    run.value = loadRun(saved)
    if (run.value) break
    // Too old, or not something the game can play.
    lost.value = true
    attempt(() => store().removeItem(KEY))
  }
  if (run.value) lost.value = false

  watch(run, (now) => {
    for (const store of stores) {
      attempt(() => (now ? store().setItem(KEY, saveRun(now)) : store().removeItem(KEY)))
    }
  })
})

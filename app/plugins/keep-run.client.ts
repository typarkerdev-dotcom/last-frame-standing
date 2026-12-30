import { loadRun, saveRun } from '#shared/utils/saved-run'

const KEY = 'last-frame-standing:run'

/**
 * Keeps the run through a refresh. It's saved for this tab only; carrying on after
 * the tab is closed is SCRUM-39.
 */
export default defineNuxtPlugin(() => {
  const run = useRun()
  // Storage can be blocked or full. The game still plays without it.
  try {
    run.value = loadRun(sessionStorage.getItem(KEY))
  } catch {
    return
  }
  watch(run, (now) => {
    try {
      if (now) sessionStorage.setItem(KEY, saveRun(now))
      else sessionStorage.removeItem(KEY)
    } catch {
      // Nothing to do: the run just won't outlast a refresh.
    }
  })
})

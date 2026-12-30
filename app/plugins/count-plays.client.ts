import { markCounted, newlyReached } from '#shared/utils/signals'

/** Counts how far runs get. Starts, skips and Play again are counted where they happen. */
export default defineNuxtPlugin(() => {
  const run = useRun()
  watch(run, (now) => {
    const reached = now ? newlyReached(now) : []
    if (!now || reached.length === 0) return
    for (const signal of reached) countPlay({ signal })
    run.value = markCounted(now, reached)
  })

  // The last moment a browser promises to tell a page about, phones included.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') sendCounts()
  })
})

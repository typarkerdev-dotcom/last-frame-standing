import type { Film } from '#shared/utils/run'

/** Long enough to see which film won, short enough to keep the game moving. */
const LIT_MS = 320

/** Lights up the film just tapped for a moment, then calls `done` with it. */
export function useLitPick(done: (film: Film) => void) {
  const lit = ref<Film>()
  let timer: ReturnType<typeof setTimeout> | undefined
  onUnmounted(() => clearTimeout(timer))
  return {
    lit,
    light(film: Film) {
      if (lit.value) return
      lit.value = film
      timer = setTimeout(() => done(film), LIT_MS)
    },
  }
}

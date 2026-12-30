const KEY = 'last-frame-standing:tutorial'

/** Remembers, in this browser, that the player has seen or skipped the tutorial. */
export function useTutorial() {
  // Also kept in memory, so blocked storage doesn't bring it back before every run.
  const seenNow = useState('tutorial-seen', () => false)
  return {
    seen: () => seenNow.value || attempt(() => localStorage.getItem(KEY)) === 'seen',
    markSeen() {
      seenNow.value = true
      attempt(() => localStorage.setItem(KEY, 'seen'))
    },
  }
}

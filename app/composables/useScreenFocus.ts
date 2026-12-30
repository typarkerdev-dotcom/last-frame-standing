import type { ShallowRef } from 'vue'

/**
 * Moves the keyboard and screen reader to a new screen's heading once it's in play,
 * so the heading and its `aria-describedby` are read out. Without it they'd be left
 * on a button that has gone.
 */
export function useScreenFocus(
  screen: Readonly<ShallowRef<HTMLElement | null>>,
  active: () => boolean = () => true,
) {
  function focusHeading() {
    if (active()) screen.value?.querySelector('h1')?.focus({ preventScroll: true })
  }
  onMounted(focusHeading)
  watch(active, focusHeading, { flush: 'post' })
  return focusHeading
}

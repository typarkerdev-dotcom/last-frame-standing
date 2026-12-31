<script setup lang="ts">
import { canContinue } from '#shared/utils/saved-run'

// The title screen. A player with a run to go back to skips it.
definePageMeta({
  // The start sheet has it too. With only one of the two, Vue swaps them at once.
  pageTransition: { name: 'dissolve' },
  middleware: () => {
    // The server can't see a saved run, and the first page has to match what it drew.
    if (import.meta.server || useNuxtApp().isHydrating) return
    if (canContinue(useRun().value)) return navigateTo('/start', { replace: true })
  },
})

const start = publicFile('/start')
useHead({
  title: 'Last Frame Standing',
  script: [
    {
      // Runs before anything shows, so the theater doesn't flash up on the way past.
      innerHTML: `try{if(localStorage.getItem('${UNFINISHED_KEY}'))location.replace('${start}')}catch{}`,
      tagPriority: 'critical',
    },
  ],
})

useTracks({ ahead: true })

const run = useRun()
const lost = useRunLost()
const arrived = import.meta.client && !useNuxtApp().isHydrating
const heading = useTemplateRef<HTMLElement>('heading')

/** Stays as the player left it if they come back to this screen. */
const paused = useState('lights-paused', () => false)
// The lights wait for the page's scripts, so there's never motion without its Pause button.
const ready = ref(false)

onMounted(() => {
  // A run saved before the script above had anything to go by, or one that can't be reopened.
  if (canContinue(run.value) || lost.value) return navigateTo('/start', { replace: true })
  ready.value = true
  if (arrived) heading.value?.focus({ preventScroll: true })
})
</script>

<template>
  <main class="title" :class="{ 'title--still': paused || !ready }">
    <h1 ref="heading" class="sr-only" tabindex="-1">Last Frame Standing</h1>
    <GameTheater />
    <div class="title__call">
      <p class="title__lede">A night at the movies, one year at a time.</p>
      <GameButton class="title__ticket" to="/start">
        Get your ticket<GameIcon name="arrow-right" />
      </GameButton>
    </div>
    <button
      v-if="ready"
      type="button"
      class="title__lights lfs-text-label-button"
      @click="paused = !paused"
    >
      {{ paused ? 'Lights on' : 'Pause lights' }}<GameIcon :name="paused ? 'play' : 'pause'" />
    </button>
  </main>
</template>

<style>
.title {
  /* The theater's width follows the room left over these two. */
  --title-call: 231px;
  --title-sky: 60px;

  container-type: inline-size;
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  min-height: 100svh;
}

.title__call {
  display: flex;
  flex: none;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  gap: var(--lfs-space-5);
  min-height: var(--title-call);
  padding: var(--lfs-space-5) var(--lfs-space-6) 34px;
}

.title__lede {
  margin: 0;
  color: var(--lfs-color-text-secondary);
  text-align: center;
}

.title__ticket {
  flex: none;
  width: 100%;
  max-width: 400px;
}

.title__lights {
  position: absolute;
  top: var(--lfs-space-2);
  right: var(--lfs-space-4);
  display: flex;
  align-items: center;
  gap: var(--lfs-space-2);
  height: 52px;
  padding: 0 var(--lfs-space-6);
  border: 0;
  border-radius: var(--lfs-radius-md);
  background: none;
  color: var(--lfs-color-text-brass);
  cursor: pointer;
}

.title__lights:hover {
  color: var(--lfs-color-text-brass-light);
}

.title__lights:focus-visible {
  border-radius: var(--lfs-radius-md);
}

/* Phones with the browser's own bars showing. */
@media (max-width: 899px) and (max-height: 809px) {
  .title {
    --title-call: 150px;
  }

  .title__call {
    gap: var(--lfs-space-4);
    padding-bottom: var(--lfs-space-5);
  }
}

@media (min-width: 900px) {
  .title {
    --title-call: 138px;
    --title-sky: 90px;
  }

  .title__call {
    flex-direction: row;
    justify-content: center;
    gap: var(--lfs-space-8);
    padding-block: 0;
    background: var(--lfs-color-bg-surface);
  }

  .title__lede {
    font-size: var(--lfs-text-body-l-font-size);
    line-height: var(--lfs-text-body-l-line-height);
  }

  .title__ticket {
    width: 260px;
  }

  .title__lights {
    top: 28px;
    right: var(--lfs-space-10);
  }
}

/* Nothing to pause. */
@media (prefers-reduced-motion: reduce) {
  .title__lights {
    display: none;
  }
}

/* It still takes taps as it goes: Play is right under the ticket, so a double tap would press both. */
.dissolve-leave-active {
  position: absolute;
  inset: 0 0 auto;
  z-index: 2;
  transition: opacity 400ms ease-out;
}

.dissolve-leave-to {
  opacity: 0;
}
</style>

<script setup lang="ts">
import { CARD_POSTER_SIZES, posterSources } from '#shared/utils/posters'
import type { Film } from '#shared/utils/run'

// The moment after a pick. The kept film's poster leaves its place on the pick
// screen and grows until it takes over, its director and budget come up under it,
// and then the game moves on by itself.
const props = defineProps<{ film: Film; from: DOMRect }>()
const emit = defineEmits<{
  /** The pick screen is fully hidden, so the next year can load behind this. */
  covered: []
  done: []
}>()

const GROW_MS = 600
/** From the tap until the next year starts to show. */
const SHOW_MS = 1900

const poster = computed(() => props.film.posterPath && posterSources(props.film.posterPath))
const failed = ref(false)

const frame = useTemplateRef<HTMLElement>('frame')
const timers: ReturnType<typeof setTimeout>[] = []
onMounted(() => {
  grow(frame.value!)
  timers.push(
    setTimeout(() => emit('covered'), GROW_MS + 50),
    setTimeout(() => emit('done'), SHOW_MS),
  )
})
onUnmounted(() => timers.forEach(clearTimeout))

/** Starts the poster at the size and place of the one that was picked. */
function grow(el: HTMLElement) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const to = el.getBoundingClientRect()
  const { from } = props
  const x = from.x + from.width / 2 - (to.x + to.width / 2)
  const y = from.y + from.height / 2 - (to.y + to.height / 2)
  el.animate(
    [
      { transform: `translate(${x}px, ${y}px) scale(${from.width / to.width})` },
      { transform: 'none' },
    ],
    { duration: GROW_MS, easing: 'cubic-bezier(0.45, 0, 0.15, 1)' },
  )
}
</script>

<template>
  <!-- Screen readers hear the pick from the page's live region, which outlasts this. -->
  <div class="reveal" aria-hidden="true">
    <div class="reveal__backdrop" />
    <div class="reveal__show">
      <div ref="frame" class="reveal__poster">
        <template v-if="poster && !failed">
          <!-- The picked card's own image, already downloaded, shows until the sharp one loads. -->
          <img
            :src="poster.src"
            :srcset="poster.srcset"
            :sizes="CARD_POSTER_SIZES"
            alt=""
            @error="failed = true"
          />
          <img
            :src="poster.src"
            :srcset="poster.srcset"
            sizes="(min-width: 900px) 520px, 90vw"
            alt=""
            decoding="async"
          />
        </template>
        <span v-else class="reveal__title lfs-text-heading-h2">{{ film.title }}</span>
      </div>
      <p v-if="film.director" class="reveal__director">Directed by {{ film.director }}</p>
      <GameTicketStub :budget-usd="film.budgetUsd" />
    </div>
  </div>
</template>

<style>
.reveal {
  position: fixed;
  inset: 0;
  z-index: 10;
  display: flex;
  overflow: hidden;
}

.reveal__backdrop {
  position: absolute;
  inset: 0;
  background: var(--lfs-color-bg-canvas);
  animation: reveal-fade 500ms ease-in-out backwards;
}

.reveal__show {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--lfs-space-4);
  margin: auto;
}

/* As big as the screen allows, with room under it for the director and ticket. */
.reveal__poster {
  position: relative;
  z-index: 1;
  display: flex;
  height: min(100vh - 188px, (100vw - 40px) * 1.5);
  height: min(100svh - 188px, (100vw - 40px) * 1.5);
  aspect-ratio: 2 / 3;
  border: var(--lfs-space-1) solid var(--lfs-color-decor-brass-light);
  border-radius: var(--lfs-radius-md);
  background: url('/poster-placeholder.svg') center / 100% 100%;
  box-shadow: var(--lfs-shadow-glow-spotlight);
}

.reveal__poster img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border-radius: var(--lfs-radius-sm);
  object-fit: cover;
}

.reveal__title {
  width: 100%;
  margin-top: auto;
  padding: var(--lfs-space-4);
  background: var(--lfs-color-bg-scrim);
  text-align: center;
  overflow-wrap: break-word;
}

/* A long list of directors is cut short. */
.reveal__director {
  max-width: calc(100vw - 40px);
  margin: 0;
  overflow: hidden;
  color: var(--lfs-color-text-primary);
  line-height: 24px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (max-height: 645px) {
  .reveal__show {
    gap: var(--lfs-space-3);
  }

  .reveal__poster {
    height: min(100vh - 146px, (100vw - 40px) * 1.5);
    height: min(100svh - 146px, (100vw - 40px) * 1.5);
  }

  .reveal .ticket-stub {
    --ticket-scale: 1;
  }
}

/* The words come up as the poster settles. */
.reveal__director,
.reveal .ticket-stub {
  animation: reveal-rise 400ms cubic-bezier(0.2, 0, 0.2, 1) 350ms backwards;
}

.reveal .ticket-stub {
  animation-delay: 430ms;
}

@keyframes reveal-fade {
  from {
    opacity: 0;
  }
}

@keyframes reveal-rise {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
}

/* Then it all fades into the next year. */
.reveal-leave-active,
.reveal-leave-active .reveal__show {
  transition:
    opacity 400ms ease-in-out,
    transform 400ms ease-in-out;
}

.reveal-leave-to {
  opacity: 0;
}

.reveal-leave-to .reveal__show {
  transform: scale(1.04);
}

/* With reduced motion, everything only fades. */
@media (prefers-reduced-motion: reduce) {
  .reveal__show {
    animation: reveal-fade 300ms ease-in-out backwards;
  }

  .reveal__director,
  .reveal .ticket-stub {
    animation: none;
  }

  .reveal-leave-to .reveal__show {
    transform: none;
  }
}
</style>

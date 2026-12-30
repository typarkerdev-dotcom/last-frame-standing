<script setup lang="ts">
import { CARD_POSTER_SIZES, posterSources } from '#shared/utils/posters'
import type { Film } from '#shared/utils/run'

// The moment after a pick: the kept film's poster, director and budget take over the whole
// screen, then the game moves on by itself.
const props = defineProps<{ film: Film }>()
const emit = defineEmits<{ done: [] }>()

const SHOW_MS = 1500

const poster = computed(() => props.film.posterPath && posterSources(props.film.posterPath))
const failed = ref(false)

let timer: ReturnType<typeof setTimeout>
onMounted(() => {
  timer = setTimeout(() => emit('done'), SHOW_MS)
})
onUnmounted(() => clearTimeout(timer))
</script>

<template>
  <!-- Screen readers hear the pick from the page's live region, which outlasts this. -->
  <div class="reveal" aria-hidden="true">
    <div class="reveal__show">
      <div class="reveal__poster">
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
  background: var(--lfs-color-bg-canvas);
}

.reveal__show {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--lfs-space-4);
  margin: auto;
}

/* As big as the screen allows, with room under it for the director and ticket. */
.reveal__poster {
  position: relative;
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

.reveal-enter-active .reveal__show {
  transition:
    scale 250ms cubic-bezier(0.2, 0.9, 0.3, 1.1),
    opacity 120ms ease-out;
}

.reveal-enter-from .reveal__show {
  opacity: 0;
  scale: 0.5;
}

.reveal-leave-active {
  transition: opacity 200ms ease-in;
}

.reveal-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .reveal-enter-active .reveal__show,
  .reveal-leave-active {
    transition: none;
  }
}
</style>

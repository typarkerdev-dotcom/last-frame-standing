<script setup lang="ts">
import { CARD_POSTER_SIZES, posterSources } from '#shared/utils/posters'
import type { Film } from '#shared/utils/run'

// The moment after a pick. The kept film's poster leaves its place on the pick
// screen and grows until it takes over, its director and budget come up under it,
// and then the game moves on by itself, or sooner on a click. It also crowns the
// gauntlet's `champion`, named in place of the budget, for a little longer.
const props = defineProps<{ film: Film; from: DOMRect; champion?: boolean }>()
const emit = defineEmits<{
  /** The pick screen is fully hidden, so the next year can load behind this. */
  covered: []
  done: []
  /** The player clicked, or pressed a key, to move on early. */
  skip: []
}>()

const GROW_MS = 600
/** From the tap until the next year starts to show. */
const SHOW_MS = 1900
const CHAMPION_SHOW_MS = 2800

const poster = computed(() => props.film.posterPath && posterSources(props.film.posterPath))
const failed = ref(false)

const frame = useTemplateRef<HTMLElement>('frame')
const timers: ReturnType<typeof setTimeout>[] = []
onMounted(() => {
  grow(frame.value!)
  timers.push(
    setTimeout(() => emit('covered'), GROW_MS + 50),
    setTimeout(() => emit('done'), props.champion ? CHAMPION_SHOW_MS : SHOW_MS),
  )
})
onUnmounted(() => timers.forEach(clearTimeout))

function onKey(event: KeyboardEvent) {
  // Space must not scroll the page behind this, nor Tab wander off into it.
  if ([' ', 'Tab'].includes(event.key)) event.preventDefault()
  if (['Enter', ' ', 'Escape'].includes(event.key) && !event.repeat) emit('skip')
}
onMounted(() => window.addEventListener('keydown', onKey))
onUnmounted(() => window.removeEventListener('keydown', onKey))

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
  <div class="reveal" aria-hidden="true" @click="emit('skip')">
    <div class="reveal__backdrop" />
    <div class="reveal__beam reveal__beam--left" />
    <div class="reveal__beam reveal__beam--right" />
    <div class="reveal__show">
      <div ref="frame" class="reveal__poster">
        <!-- Two sets of bulbs, every other one, that take turns being bright. -->
        <svg v-for="n in 2" :key="n" class="reveal__bulbs">
          <rect width="100%" height="100%" rx="10" pathLength="96" :stroke-dashoffset="n" />
        </svg>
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
        <span class="reveal__glint" />
      </div>
      <template v-if="champion">
        <p class="reveal__crown lfs-text-heading-h1">Last frame standing</p>
        <p class="reveal__director">{{ film.title }}</p>
      </template>
      <template v-else>
        <p v-if="film.director" class="reveal__director">Directed by {{ film.director }}</p>
        <GameTicketStub :budget-usd="film.budgetUsd" />
      </template>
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
  padding-top: var(--lfs-space-2);
}

/* As big as the screen allows, with room under it for the director and ticket. */
.reveal__poster {
  position: relative;
  z-index: 1;
  display: flex;
  height: min(100vh - 206px, (100vw - 48px) * 1.5);
  height: min(100svh - 206px, (100vw - 48px) * 1.5);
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

/* A ring of marquee bulbs just outside the frame, switched on as the poster settles. */
.reveal__bulbs {
  position: absolute;
  inset: -14px;
  width: calc(100% + 28px);
  height: calc(100% + 28px);
  overflow: visible;
  animation:
    reveal-fade 250ms ease-out 450ms backwards,
    reveal-twinkle 700ms ease-in-out 700ms infinite alternate;
}

.reveal__bulbs + .reveal__bulbs {
  animation-direction: normal, alternate-reverse;
}

.reveal__bulbs rect {
  fill: none;
  stroke: var(--lfs-color-decor-brass-light);
  stroke-width: 6px;
  stroke-linecap: round;
  stroke-dasharray: 0.01 1.99;
}

/* A band of light that crosses the poster once. */
.reveal__glint {
  position: absolute;
  inset: 0;
  overflow: hidden;
  border-radius: var(--lfs-radius-sm);
}

.reveal__glint::before {
  content: '';
  position: absolute;
  inset: -10% 0;
  background: linear-gradient(105deg, transparent 35%, rgb(255 255 255 / 35%) 50%, transparent 65%);
  transform: translateX(110%);
  animation: reveal-glint 800ms ease-in-out 550ms backwards;
}

/* Premiere spotlights that swing up from the bottom corners and cross behind the poster. */
.reveal__beam {
  position: absolute;
  bottom: -5vh;
  width: 34vh;
  height: 130vh;
  background: linear-gradient(to top, var(--lfs-color-decor-brass-light), transparent 90%);
  clip-path: polygon(47% 100%, 53% 100%, 100% 0, 0 0);
  opacity: 0.22;
  transform-origin: 50% 100%;
  animation:
    reveal-fade 400ms ease-out 250ms backwards,
    reveal-swing 1900ms cubic-bezier(0.3, 0, 0.2, 1) 250ms backwards;
}

.reveal__beam--left {
  --swing: -18deg;

  left: calc(max(0px, 50vw - 75vh) - 17vh);
  transform: rotate(24deg);
}

.reveal__beam--right {
  --swing: 18deg;

  right: calc(max(0px, 50vw - 75vh) - 17vh);
  transform: rotate(-24deg);
}

/* A long list of directors is cut short. */
.reveal__director {
  max-width: calc(100vw - 40px);
  margin: 10px 0 0;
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
    height: min(100vh - 164px, (100vw - 48px) * 1.5);
    height: min(100svh - 164px, (100vw - 48px) * 1.5);
  }

  .reveal .ticket-stub {
    --ticket-scale: 1;
  }
}

.reveal__crown {
  margin: 10px 0 0;
  color: var(--lfs-color-text-brass-light);
  text-align: center;
}

.reveal__crown + .reveal__director {
  margin-top: 0;
}

/* The words come up as the poster settles. */
.reveal__crown,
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

@keyframes reveal-twinkle {
  from {
    opacity: 1;
  }
  to {
    opacity: 0.35;
  }
}

@keyframes reveal-glint {
  from {
    transform: translateX(-110%);
  }
}

@keyframes reveal-swing {
  from {
    transform: rotate(var(--swing));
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

/* With reduced motion, everything only fades, and the lights stay still. */
@media (prefers-reduced-motion: reduce) {
  .reveal__show,
  .reveal__beam {
    animation: reveal-fade 300ms ease-in-out backwards;
  }

  .reveal__crown,
  .reveal__director,
  .reveal .ticket-stub,
  .reveal__bulbs,
  .reveal__bulbs + .reveal__bulbs,
  .reveal__glint::before {
    animation: none;
  }

  .reveal-leave-to .reveal__show {
    transform: none;
  }
}
</style>

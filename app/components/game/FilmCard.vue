<script setup lang="ts">
import { creditLines, type Credit } from '#shared/utils/cast-and-crew'
import type { Film } from '#shared/utils/run'
import { createTapGuard } from '#shared/utils/tap-guard'

// Who made one film, over the end-of-run screen: a panel on a wide screen, and a
// sheet from the bottom on a phone. It's in the page only while it's open.
const props = defineProps<{ film: Film }>()
const emit = defineEmits<{ closed: [] }>()

const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const title = useTemplateRef<HTMLElement>('title')

const credits = ref<Credit[]>()
const failed = ref(false)
const lines = computed(() => credits.value && creditLines(credits.value))

async function load() {
  failed.value = false
  try {
    credits.value = await $fetch<Credit[]>(`/api/films/${props.film.id}/credits`, {
      timeout: LOAD_TIMEOUT_MS,
    })
  } catch {
    failed.value = true
  }
}

const focusTitle = () => title.value?.focus({ preventScroll: true })

// The button goes away while it loads, so the keyboard's place moves back to the top.
function retry() {
  load()
  focusTitle()
}

onMounted(() => {
  dialog.value?.showModal()
  // Opening a dialog moves the keyboard to its first control.
  focusTitle()
  load()
})

// The second tap of a double tap on the film must not close its card.
const taps = createTapGuard()
function close() {
  if (taps.accept()) dialog.value?.close()
}
</script>

<template>
  <!-- A click on the dialog itself, and not something in it, is on the dark around the card. -->
  <dialog
    ref="dialog"
    class="film-card"
    aria-labelledby="film-card-title"
    @click.self="close"
    @close="emit('closed')"
  >
    <button type="button" class="film-card__close" aria-label="Close" @click="close">
      <GameIcon name="close" />
    </button>
    <div class="film-card__scroll">
      <div class="film-card__body">
        <GamePosterCard class="film-card__poster" :film="film" bare />
        <header class="film-card__top">
          <p class="film-card__year lfs-text-label-marquee">{{ film.year }}</p>
          <h2
            id="film-card-title"
            ref="title"
            class="film-card__title"
            :class="{ 'film-card__title--long': film.title.length > 30 }"
            tabindex="-1"
          >
            {{ film.title }}
          </h2>
        </header>
        <GameTicketStub class="film-card__budget" :budget-usd="film.budgetUsd" />
        <div class="film-card__credits">
          <div v-if="failed" class="film-card__message">
            <p role="alert">
              The cast and crew didn't load. Check your connection, then try again.
            </p>
            <GameButton variant="secondary" @click="retry">Try again</GameButton>
          </div>
          <p v-else-if="!lines" class="film-card__message" role="status">
            Loading the cast and crew…
          </p>
          <p v-else-if="lines.length === 0" class="film-card__message">
            TMDB doesn't list who made this film.
          </p>
          <dl v-else class="film-card__lines">
            <div v-for="{ label, names } in lines" :key="label" class="film-card__line">
              <dt class="lfs-text-body-s">{{ label }}</dt>
              <dd
                class="film-card__names lfs-text-title-card"
                :class="{ 'film-card__names--many': names.length > 3 }"
              >
                <span v-for="name in names" :key="name">{{ name }}</span>
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  </dialog>
</template>

<style>
.film-card {
  width: 100%;
  max-width: 640px;
  max-height: 92vh;
  max-height: 92dvh;
  margin: auto auto 0;
  padding: 0;
  overflow: hidden;
  border: 0;
  border-top: var(--lfs-border-thin) solid var(--lfs-color-border-brass);
  border-radius: var(--lfs-radius-xl) var(--lfs-radius-xl) 0 0;
  background: var(--lfs-color-bg-surface);
  box-shadow: var(--lfs-shadow-elevation-3);
  color: var(--lfs-color-text-primary);
}

.film-card[open] {
  display: flex;
  animation: film-card-up 280ms cubic-bezier(0.2, 0, 0.2, 1);
}

.film-card::backdrop {
  background: var(--lfs-color-bg-scrim);
  animation: film-card-dim 200ms ease-out;
}

/* The page underneath doesn't scroll along. */
html:has(.film-card[open]) {
  overflow: hidden;
}

/* It stays put while a tall card scrolls under it. */
.film-card__close {
  position: absolute;
  top: var(--lfs-space-3);
  right: var(--lfs-space-3);
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  padding: 0;
  border: 0;
  border-radius: var(--lfs-radius-full);
  background: var(--lfs-color-bg-surface);
  color: var(--lfs-color-text-primary);
  cursor: pointer;
}

.film-card__close:hover {
  background: var(--lfs-color-bg-raised);
}

.film-card__close:focus-visible {
  border-radius: var(--lfs-radius-full);
}

.film-card__close .game-icon {
  width: 22px;
  height: 22px;
}

.film-card__scroll {
  flex: 1;
  min-width: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.film-card__body {
  display: grid;
  grid-template-areas:
    'poster top'
    'poster budget'
    'credits credits';
  grid-template-rows: 1fr auto auto;
  grid-template-columns: 116px minmax(0, 1fr);
  column-gap: var(--lfs-space-4);
  padding: var(--lfs-space-6) var(--lfs-space-5)
    calc(var(--lfs-space-8) + env(safe-area-inset-bottom));
}

.film-card__poster {
  grid-area: poster;
  align-self: start;
}

.film-card__top {
  display: flex;
  grid-area: top;
  flex-direction: column;
  gap: var(--lfs-space-1);
  min-width: 0;
  padding-right: var(--lfs-space-8);
}

.film-card__year,
.film-card__title,
.film-card__message p {
  margin: 0;
}

.film-card__year {
  color: var(--lfs-color-text-brass);
}

.film-card__title {
  overflow-wrap: break-word;
  text-wrap: balance;
}

.film-card__title--long {
  font-size: 1.5rem;
}

/* The reveal's ticket, without its "Admit one" end. */
.film-card__budget {
  --ticket-scale: 0.9;

  grid-area: budget;
  justify-self: start;
  margin-top: var(--lfs-space-3);
  background: var(--lfs-color-bg-canvas);
}

.film-card__budget::before,
.film-card__budget::after {
  background: var(--lfs-color-bg-surface);
}

.film-card__budget .ticket-stub__admit {
  display: none;
}

.film-card__budget .ticket-stub__body {
  flex: 1;
  align-items: center;
  border-left: 0;
}

.film-card__credits {
  grid-area: credits;
  margin-top: var(--lfs-space-5);
  padding-top: var(--lfs-space-5);
  border-top: var(--lfs-border-thin) solid var(--lfs-color-border-subtle);
}

/* About as tall as the credits, so the card hardly moves when they arrive. */
.film-card__message {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--lfs-space-4);
  min-height: 300px;
  margin: 0;
  color: var(--lfs-color-text-secondary);
}

.film-card__message .game-button {
  flex: none;
  min-width: 160px;
}

/* Set like the credits at the end of a film: roles on the left, names on the right. */
.film-card__lines {
  display: flex;
  flex-direction: column;
  gap: var(--lfs-space-3);
  margin: 0;
}

.film-card__line {
  display: grid;
  grid-template-columns: 7.375rem minmax(0, 1fr);
  align-items: baseline;
  column-gap: var(--lfs-space-4);
}

.film-card__line dt {
  color: var(--lfs-color-text-secondary);
  text-align: right;
}

.film-card__names {
  display: grid;
  gap: var(--lfs-space-1) var(--lfs-space-4);
  min-width: 0;
  margin: 0;
  overflow-wrap: break-word;
}

@keyframes film-card-up {
  from {
    transform: translateY(100%);
  }
}

@keyframes film-card-in {
  from {
    opacity: 0;
    transform: translateY(20px) scale(0.97);
  }
}

@keyframes film-card-dim {
  from {
    opacity: 0;
  }
}

@media (min-width: 900px) {
  .film-card {
    max-width: 860px;
    max-height: calc(100vh - 2 * var(--lfs-space-6));
    margin: auto;
    border: var(--lfs-border-thin) solid var(--lfs-color-border-brass);
    border-radius: var(--lfs-radius-lg);
  }

  .film-card[open] {
    animation-name: film-card-in;
    animation-duration: 240ms;
  }

  .film-card__body {
    grid-template-areas:
      'poster top'
      'poster credits'
      'budget credits';
    grid-template-rows: auto 1fr auto;
    grid-template-columns: 224px minmax(0, 1fr);
    column-gap: var(--lfs-space-10);
    padding: var(--lfs-space-10);
  }

  .film-card__top {
    gap: var(--lfs-space-2);
  }

  .film-card__title {
    font-size: var(--lfs-text-heading-h1-font-size);
  }

  .film-card__title--long {
    font-size: var(--lfs-text-heading-h2-font-size);
  }

  .film-card__budget {
    --ticket-scale: 1;

    justify-self: stretch;
    margin-top: var(--lfs-space-4);
  }

  .film-card__credits {
    margin-top: var(--lfs-space-6);
    padding-top: var(--lfs-space-6);
  }

  .film-card__names--many {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (prefers-reduced-motion: reduce) {
  .film-card[open],
  .film-card::backdrop {
    animation: none;
  }
}
</style>

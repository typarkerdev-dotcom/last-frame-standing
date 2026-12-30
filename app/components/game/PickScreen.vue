<script setup lang="ts">
import { shuffle, type Film, type Shortlist } from '#shared/utils/run'

// One year of a run. The parent gives it a new key each year, so every year
// starts fresh: only this year's films, in a new order. Until it's `active`, it
// loads behind the last year's reveal, out of reach.
const props = defineProps<{
  track: string
  year: number
  active: boolean
  /** The film the reveal is showing, if it came from this year. */
  taken?: Film
  /** The last pick, while it can still be taken back. */
  undoable: Film | null
}>()
const emit = defineEmits<{
  /** `from` is where the poster is on the screen, so the reveal can start there. */
  keep: [film: Film, from: DOMRect]
  skip: []
  undo: []
}>()

function keep(film: Film, event: MouseEvent) {
  const poster = (event.currentTarget as HTMLElement).querySelector('.poster-card__case')!
  emit('keep', film, poster.getBoundingClientRect())
}

const films = ref<Film[]>([])

const { data, status, refresh } = useFetch<Shortlist>(
  () => `/api/shortlists/${props.track}/${props.year}`,
  { lazy: true },
)
// Shuffled here, not on the server, because the server's answer is cached for everyone.
watch(
  data,
  (list) => {
    if (list) films.value = shuffle(list.films)
  },
  { immediate: true },
)

// Tell screen readers and keyboards that a new year has started.
const sign = useTemplateRef<ComponentPublicInstance>('sign')
function announce() {
  if (props.active) sign.value?.$el.focus({ preventScroll: true })
}
onMounted(announce)
watch(() => props.active, announce, { flush: 'post' })
</script>

<template>
  <main class="pick" :inert="!active">
    <GameYearSign ref="sign" class="pick__sign" :text="year" tabindex="-1" />

    <div v-if="status === 'error'" class="game-message">
      <p role="alert">The films for {{ year }} didn't load.</p>
      <GameButton variant="secondary" @click="refresh()">Try again</GameButton>
    </div>
    <template v-else>
      <p class="pick__line lfs-text-body-s">Pick one film to keep, or skip the year.</p>
      <div
        class="pick__posters"
        role="group"
        :aria-label="`Films from ${year}`"
        :aria-busy="films.length === 0"
      >
        <button
          v-for="film in films"
          :key="film.id"
          type="button"
          class="pick__film"
          @click="keep(film, $event)"
        >
          <GamePosterCard :film="film" :taken="film.id === taken?.id" />
        </button>
        <template v-if="films.length === 0">
          <GamePosterCard v-for="n in 6" :key="n" class="pick__empty" aria-hidden="true" />
        </template>
      </div>
    </template>

    <div class="pick__actions game-actions">
      <GameButton v-if="undoable" variant="secondary" @click="emit('undo')">
        Undo {{ undoable.year }} pick
      </GameButton>
      <GameButton :disabled="status === 'pending'" @click="emit('skip')">
        Skip this year
      </GameButton>
    </div>
  </main>
</template>

<style>
.pick {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  padding-top: var(--lfs-space-3);
}

.pick__posters {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 104px));
  justify-content: space-between;
  gap: var(--lfs-space-3) var(--lfs-space-2);
  width: 100%;
  max-width: 390px;
  margin-top: var(--lfs-space-3);
  padding: 0 var(--lfs-space-5);
}

.pick__film {
  display: flex;
  align-items: flex-start;
  min-width: 0;
  padding: 0;
  border: 0;
  border-radius: var(--lfs-radius-md);
  background: none;
  font: inherit;
  cursor: pointer;
}

.pick__film:focus-visible {
  box-shadow: none;
}

.pick__film:focus-visible .poster-card__case {
  box-shadow: var(--lfs-shadow-glow-focus);
}

.pick__film:active .poster-card__case {
  background: var(--lfs-color-decor-brass-light);
  box-shadow: var(--lfs-shadow-glow-spotlight);
}

/* The lamp comes on over the poster the mouse is on. */
@media (hover: hover) {
  .pick__film:hover .poster-card__case {
    background: var(--lfs-color-decor-brass);
  }

  .pick__film:hover .poster-card__lamp,
  .pick__film:hover:not(:focus-visible) .poster-card__case {
    box-shadow: var(--lfs-shadow-glow-spotlight);
  }
}

.pick__empty {
  opacity: 0.4;
}

/* On a phone, the prompt sits above the buttons. */
.pick__line {
  display: flex;
  order: 1;
  justify-content: center;
  width: 100%;
  margin: auto 0 0;
  padding: var(--lfs-space-3) var(--lfs-space-5);
  color: var(--lfs-color-text-secondary);
  white-space: nowrap;
}

.pick__actions {
  order: 2;
  align-self: stretch;
}

@media (max-width: 899px) and (max-height: 809px) {
  .pick {
    padding-top: var(--lfs-space-2);
  }

  .pick__posters {
    grid-template-columns: repeat(3, 80px);
    justify-content: center;
    /* 40px apart, or closer on a screen too narrow for that. */
    gap: 10px min(var(--lfs-space-10), (100vw - 280px) / 2);
    margin-top: 10px;
  }

  .pick__line {
    padding-block: 6px;
  }
}

/* The year moves up beside the progress, in place of the game's name. */
@media (max-width: 899px) and (max-height: 645px) {
  .game-shell:has(.pick) .game-shell__bar {
    height: 62px;
  }

  .game-shell:has(.pick) .game-shell__name {
    visibility: hidden;
  }

  .pick__sign {
    position: absolute;
    top: 9px;
    left: var(--lfs-space-5);
  }

  .pick__posters {
    margin-top: 0;
  }
}

/* On a wide screen, one row of posters under the prompt. */
@media (min-width: 900px) {
  .pick {
    gap: var(--lfs-space-4);
    padding-top: var(--lfs-space-6);
  }

  .pick__sign {
    margin-top: auto;
  }

  .pick__line {
    order: 0;
    margin: 0;
    padding-block: 0;
  }

  .pick__posters {
    grid-template-columns: repeat(6, minmax(0, 160px));
    justify-content: center;
    gap: var(--lfs-space-6);
    max-width: none;
    margin-block: 0 auto;
    padding-block: var(--lfs-space-4) var(--lfs-space-2);
  }
}

/* The buttons sit right under the posters, unless the window is too short to fit them. */
@media (min-width: 900px) and (min-height: 640px) {
  .pick__posters {
    margin-bottom: 0;
  }

  .pick__actions {
    position: static;
    margin-bottom: auto;
    border-top: 0;
  }

  .pick__actions .game-button {
    width: 280px;
    height: 56px;
  }
}

@media (min-width: 900px) and (max-height: 739px) {
  .pick {
    gap: var(--lfs-space-2);
    padding-top: var(--lfs-space-2);
  }

  .pick__posters {
    padding-top: 0;
  }
}
</style>

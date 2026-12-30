<script setup lang="ts">
import { shuffle, type Film, type Shortlist, type UndoableYear } from '#shared/utils/run'

// One year of a run. The parent gives it a new key each year, so every year
// starts fresh: only this year's films, in a new order. Until it's `active`, it
// loads behind the last year's reveal, out of reach.
const props = defineProps<{
  track: string
  year: number
  active: boolean
  /** The film the reveal is showing, if it came from this year. */
  taken?: Film
  /** The year before this one, picked or skipped, which Undo goes back to. */
  undoable: UndoableYear | null
  /** What to say about the years the track passed over to get here. */
  leftOut: string | null
  /** What the last move did, for screen readers. */
  news: string
}>()
const emit = defineEmits<{
  /** `from` is where the poster is on the screen, so the reveal can start there. */
  keep: [film: Film, from: DOMRect]
  /** This year's films are on the screen. */
  shown: []
  /** Their posters are too, and the player is choosing, so the connection is free. */
  settled: []
  /** `seen` is false when the films didn't load, which says nothing about the list. */
  skip: [seen: boolean]
  undo: []
  /** This year's shortlist is gone, so carry on without the year. */
  drop: []
  restart: []
}>()

function keep(film: Film, event: MouseEvent) {
  const poster = (event.currentTarget as HTMLElement).querySelector('.poster-card__case')!
  emit('keep', film, poster.getBoundingClientRect())
}

const films = ref<Film[]>([])

/** Uses the films loaded during the year before, if they're there. */
const fetchShortlist = ((url: string, options?: object) => {
  const load = () => $fetch<Shortlist>(url, options)
  return takeAhead(url)?.catch(load) ?? load()
}) as typeof $fetch

const { data, error, status, refresh } = useFetch<Shortlist>(
  () => shortlistUrl(props.track, props.year),
  { lazy: true, timeout: LOAD_TIMEOUT_MS, $fetch: fetchShortlist },
)
/** The database no longer has a shortlist for this year, so trying again can't help. */
const missing = computed(() => status.value === 'error' && error.value?.statusCode === 404)

// Shuffled here, not on the server, because the server's answer is cached for everyone.
watch(
  data,
  (list) => {
    if (!list) return
    films.value = shuffle(list.films)
    emit('shown')
  },
  { immediate: true },
)

const posters = useTemplateRef<HTMLElement>('posters')
watch(
  () => props.active && films.value.length > 0,
  async (choosing) => {
    if (!choosing) return
    const images = [...(posters.value?.querySelectorAll('img') ?? [])]
    await Promise.allSettled(images.map((image) => image.decode()))
    if (props.active) emit('settled')
  },
  { immediate: true, flush: 'post' },
)

const focusHeading = useScreenFocus(useTemplateRef<HTMLElement>('header'), () => props.active)

// The button goes away while it loads, so the keyboard's place moves back to the top.
async function retry() {
  refresh()
  await nextTick()
  focusHeading()
}
</script>

<template>
  <main class="pick" :inert="!active">
    <header ref="header" class="pick__header">
      <GameYearSign class="pick__sign" :tag="status === 'error' ? 'h1' : 'p'" :text="year" />
      <template v-if="status !== 'error'">
        <h1
          class="pick__heading"
          tabindex="-1"
          aria-describedby="pick-news pick-line pick-left-out"
        >
          Pick your {{ year }} film
        </h1>
        <p id="pick-news" class="sr-only">{{ news }}</p>
        <p id="pick-line" class="pick__line">
          <GameTapOrClick /> a poster to keep it, or skip the year.
        </p>
        <p v-if="leftOut" id="pick-left-out" class="pick__left-out lfs-text-body-s">
          {{ leftOut }}
        </p>
      </template>
    </header>

    <div v-if="missing" class="game-message">
      <p role="alert">
        The film list has changed, and {{ year }} is no longer in it. Moving on doesn't count as a
        skip.
      </p>
      <GameButton variant="secondary" @click="emit('restart')">Start a new run</GameButton>
    </div>
    <div v-else-if="status === 'error'" class="game-message">
      <p role="alert">
        The films for {{ year }} didn't load. Your run is safe. Check your connection, then try
        again.
      </p>
      <GameButton @click="retry">Try again</GameButton>
    </div>
    <template v-else>
      <div
        ref="posters"
        class="pick__posters"
        role="group"
        :aria-label="`Films from ${year}`"
        :aria-busy="films.length === 0"
      >
        <button
          v-for="film in films"
          :key="film.id"
          type="button"
          class="pick__film film-button"
          @click="keep(film, $event)"
        >
          <GamePosterCard :film="film" action="Pick" :taken="film.id === taken?.id" />
        </button>
        <template v-if="films.length === 0">
          <GamePosterCard v-for="n in 6" :key="n" class="pick__empty" aria-hidden="true" />
        </template>
      </div>
    </template>

    <div class="pick__actions game-actions">
      <GameButton v-if="undoable" variant="secondary" @click="emit('undo')">
        Undo {{ undoable.year }} {{ undoable.move }}
      </GameButton>
      <GameButton v-if="missing" @click="emit('drop')">Move on</GameButton>
      <GameButton
        v-else
        :variant="status === 'error' ? 'secondary' : 'primary'"
        :disabled="status === 'pending'"
        @click="emit('skip', status === 'success')"
      >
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

.pick__header {
  display: flex;
  flex: none;
  flex-direction: column;
  align-items: center;
  gap: var(--lfs-space-1);
  padding: 0 var(--lfs-space-5);
  text-align: center;
}

.pick__heading,
.pick__line,
.pick__left-out {
  margin: 0;
}

.pick__left-out {
  color: var(--lfs-color-text-secondary);
}

.pick .game-message p {
  max-width: 26rem;
}

.pick__heading {
  margin-top: var(--lfs-space-1);
  color: var(--lfs-color-text-on-velvet);
  font-size: var(--lfs-text-heading-h2-font-size);
}

.pick__line {
  color: var(--lfs-color-text-brass-light);
  font-size: var(--lfs-text-body-m-font-size);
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

/* The mouse often rests where the last pick was, so the other films don't dim here. */
.pick .pick__posters > .pick__film.film-button:not(:hover) {
  opacity: 1;
}

.pick__empty {
  opacity: 0.4;
}

.pick__actions {
  align-self: stretch;
  margin-top: auto;
}

@media (max-width: 899px) {
  .pick__sign {
    --sign-scale: 0.6;
  }
}

@media (max-width: 899px) and (max-height: 829px) {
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
}

/* The year moves up beside the progress, in place of the game's name. */
@media (max-width: 899px) and (max-height: 719px) {
  .game-shell:has(.pick) .game-shell__bar {
    height: 62px;
  }

  .game-shell:has(.pick) .game-shell__name {
    visibility: hidden;
  }

  .pick__sign {
    --sign-scale: 0.39;

    position: absolute;
    top: 44px;
    left: var(--lfs-space-5);
  }

  .pick__heading {
    margin-top: 0;
  }
}

/* The marquee is hidden on screens this short. */
@media (max-width: 899px) and (max-height: 645px) {
  .pick__sign {
    top: 9px;
  }

  /* No room for both lines, and by now the player knows how to pick. */
  .pick__line:has(+ .pick__left-out) {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
}

@media (max-width: 359px) {
  .pick .pick__line {
    font-size: var(--lfs-text-body-s-font-size);
  }
}

@media (max-width: 899px) and (max-height: 599px) {
  .pick {
    padding-top: 6px;
  }

  .pick__heading {
    font-size: var(--lfs-text-heading-h3-font-size);
  }

  .pick__line {
    font-size: var(--lfs-text-body-s-font-size);
  }

  .pick__posters {
    grid-template-columns: repeat(3, 72px);
    row-gap: 6px;
    margin-top: 6px;
  }
}

/* On a wide screen, one row of posters under the prompt. */
@media (min-width: 900px) {
  .pick {
    gap: var(--lfs-space-4);
    padding-top: var(--lfs-space-6);
  }

  .pick__header {
    margin-top: auto;
  }

  .pick__heading {
    margin-top: var(--lfs-space-3);
    font-size: var(--lfs-text-heading-h1-font-size);
  }

  .pick__line {
    font-size: var(--lfs-text-body-l-font-size);
  }

  .pick__posters {
    /* Narrower in a short window, so the buttons still fit. */
    --card: min(160px, (100svh - 570px) / 1.5);

    grid-template-columns: repeat(6, minmax(0, var(--card)));
    justify-content: center;
    gap: var(--lfs-space-6);
    max-width: none;
    margin-block: 0 auto;
    padding-block: var(--lfs-space-4) var(--lfs-space-2);
  }
}

@media (min-width: 900px) {
  .pick .poster-card__action {
    bottom: -16px;
    min-width: 76px;
    height: 32px;
    font-size: var(--lfs-text-label-button-font-size);
  }
}

/* A smaller sign, so the instruction stands out. */
@media (min-width: 900px) and (min-height: 890px) and (max-height: 1099px) {
  .pick__sign {
    --sign-scale: 1.1;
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
    --card: min(160px, (100svh - 470px) / 1.5);

    padding-top: var(--lfs-space-2);
  }
}
</style>

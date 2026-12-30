<script setup lang="ts">
import { shuffle, type Film, type Shortlist } from '#shared/utils/run'

// One year of a run. The parent gives it a new key each year, so every year
// starts fresh: only this year's films, in a new order, with nothing tapped.
const props = defineProps<{ track: string; year: number }>()
const emit = defineEmits<{ keep: [film: Film]; skip: [] }>()

const films = ref<Film[]>([])
const tappedId = ref<number>()
const tapped = computed(() => films.value.find((film) => film.id === tappedId.value))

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
onMounted(() => sign.value?.$el.focus({ preventScroll: true }))
</script>

<template>
  <main class="pick">
    <GameYearSign ref="sign" class="pick__sign" :year="year" tabindex="-1" />

    <div v-if="status === 'error'" class="game-message">
      <p role="alert">The films for {{ year }} didn't load.</p>
      <GameButton variant="secondary" @click="refresh()">Try again</GameButton>
    </div>
    <template v-else>
      <p class="pick__line lfs-text-body-s" aria-live="polite">
        <span class="pick__prompt" :class="{ 'pick__prompt--tapped': tapped }">
          Keep one film from {{ year }}, or skip the year.
        </span>
        <span v-if="tapped" class="pick__detail">
          <template v-if="tapped.director">
            <span class="pick__director">Directed by {{ tapped.director }}</span
            >&nbsp;·&nbsp;</template
          >{{ tapped.year }}
        </span>
      </p>
      <div
        class="pick__posters"
        role="radiogroup"
        :aria-label="`Films from ${year}`"
        :aria-busy="films.length === 0"
      >
        <label v-for="film in films" :key="film.id" class="pick__film">
          <input v-model="tappedId" class="pick__radio" type="radio" name="film" :value="film.id" />
          <GamePosterCard :film="film" :state="film.id === tappedId ? 'tapped' : 'default'" />
        </label>
        <template v-if="films.length === 0">
          <GamePosterCard v-for="n in 6" :key="n" class="pick__empty" aria-hidden="true" />
        </template>
      </div>
    </template>

    <div class="pick__actions game-actions">
      <GameButton variant="secondary" :disabled="status === 'pending'" @click="emit('skip')">
        Skip this year
      </GameButton>
      <GameButton :disabled="!tapped" @click="tapped && emit('keep', tapped)">
        Keep this film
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
  position: relative;
  border-radius: var(--lfs-radius-md);
  cursor: pointer;
}

/* Hidden but still there for the keyboard: arrow keys move between posters. */
.pick__radio {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  opacity: 0;
  cursor: pointer;
}

.pick__radio:focus-visible + .poster-card .poster-card__case {
  box-shadow: var(--lfs-shadow-glow-focus);
}

.pick__empty {
  opacity: 0.4;
}

/* On a phone, one line above the buttons: the prompt, then the tapped film's details. */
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

.pick__detail {
  display: flex;
  min-width: 0;
  color: var(--lfs-color-text-primary);
}

.pick__director {
  overflow: hidden;
  text-overflow: ellipsis;
}

.pick__actions {
  order: 2;
  align-self: stretch;
}

@media (max-width: 899px) {
  .pick__prompt--tapped,
  .pick .poster-card__meta {
    display: none;
  }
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

/* On a wide screen, one row of posters under the prompt, with details on the tapped card. */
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

  .pick__detail {
    display: none;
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

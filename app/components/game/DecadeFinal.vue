<script setup lang="ts">
import type { Decade } from '#shared/utils/finals'
import type { Film } from '#shared/utils/run'

// All of one decade's keepers. A tap on a poster makes that film the decade winner.
const props = defineProps<{
  decade: Decade
  active: boolean
  accept: () => boolean
  news: string
}>()
const emit = defineEmits<{ pick: [film: Film] }>()

const { lit, light } = useLitPick((film) => emit('pick', film))
const name = computed(() => `${props.decade.decade}s`)
const count = computed(() => props.decade.keepers.length)
</script>

<template>
  <section
    class="decade"
    :style="{ '--count': count }"
    :class="{ 'decade--many': count > 6, 'decade--ten': count > 9 }"
  >
    <GameFinalsHeader
      eyebrow="Decade final"
      :heading="`PICK YOUR ${name} WINNER`"
      :sign="name"
      caption="Decade final"
      outcome="to make it the winner"
      :active="active"
      :news="news"
    />
    <div class="decade__posters" role="group" :aria-label="`Your films from the ${name}`">
      <button
        v-for="(film, i) in decade.keepers"
        :key="film.id"
        type="button"
        class="decade__film film-button"
        :class="{
          'film-button--won': lit?.id === film.id,
          'film-button--lost': lit && lit !== film,
        }"
        :style="{ '--turn': i }"
        @click="accept() && light(film)"
      >
        <GamePosterCard :film="film" action="Pick" :won="lit?.id === film.id" />
      </button>
    </div>
  </section>
</template>

<style>
.decade {
  --columns: 3;
  --gap: var(--lfs-space-2);
  --card: min(104px, (100vw - 40px - (var(--columns) - 1) * var(--gap)) / var(--columns));

  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--lfs-space-3);
}

.decade--many {
  --gap: var(--lfs-space-6);
  --card: 80px;
}

.decade--ten {
  --columns: 4;
  --gap: 10px;
}

.decade__posters {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--lfs-space-2) var(--gap);
  max-width: calc(var(--columns) * var(--card) + (var(--columns) - 1) * var(--gap));
}

.decade__film {
  width: var(--card);
}

/* Whole titles, since there's no tapping a film to read the rest. */
.decade .poster-card__title {
  -webkit-line-clamp: 3;
  line-clamp: 3;
}

@media (max-width: 899px) {
  .decade--many .poster-card__title {
    -webkit-line-clamp: 2;
    line-clamp: 2;
  }
}

/* The posters light up one after another, twice, to say each one can be picked. */
.decade__film .poster-card__case {
  animation: decade-turn 2600ms ease-in-out calc(500ms + var(--turn) * 110ms) 2;
}

@keyframes decade-turn {
  12% {
    background: var(--lfs-color-decor-brass-light);
    box-shadow: var(--lfs-shadow-glow-spotlight);
  }

  30% {
    background: var(--lfs-color-decor-brass-dark);
    box-shadow: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .decade__film .poster-card__case {
    animation: none;
  }
}

@media (max-width: 899px) and (max-height: 809px) {
  .decade {
    --gap: min(var(--lfs-space-10), (100vw - 280px) / 2);
    --card: 80px;

    gap: var(--lfs-space-2);
  }

  .decade--many {
    --columns: 5;
    --gap: var(--lfs-space-2);
    --card: min(64px, (100vw - 72px) / 5);
  }

  .decade--many .poster-card__title {
    font-size: var(--lfs-text-caption-font-size);
  }

  .decade--many .poster-card__action {
    min-width: 44px;
    height: 20px;
    padding: 0 var(--lfs-space-2);
    font-size: var(--lfs-text-caption-font-size);
  }
}

/* On a wide screen, one row. */
@media (min-width: 900px) {
  .decade {
    --columns: var(--count);
    --gap: var(--lfs-space-6);
    --card: min(160px, (100vw - 40px - (var(--columns) - 1) * var(--gap)) / var(--columns));

    gap: var(--lfs-space-6);
  }

  .decade--many {
    --gap: min(var(--lfs-space-6), 1.6vw);
    --card: min(140px, (100vw - 80px - (var(--columns) - 1) * var(--gap)) / var(--columns));
  }

  .decade--many .poster-card {
    gap: var(--lfs-space-2);
  }

  .decade--many .poster-card__title {
    font-size: var(--lfs-text-label-small-font-size);
    font-weight: var(--lfs-text-label-small-font-weight);
    line-height: var(--lfs-text-label-small-line-height);
  }
}
</style>

<script setup lang="ts">
import type { Decade } from '#shared/utils/finals'
import type { Film } from '#shared/utils/run'

// All of one decade's keepers. A tap on a poster makes that film the decade winner.
const props = defineProps<{ decade: Decade; active: boolean; accept: () => boolean }>()
const emit = defineEmits<{ pick: [film: Film] }>()

const { lit, light } = useLitPick((film) => emit('pick', film))
const name = computed(() => `${props.decade.decade}s`)
const count = computed(() => props.decade.keepers.length)
</script>

<template>
  <section class="decade" :class="{ 'decade--many': count > 6, 'decade--ten': count > 9 }">
    <GameFinalsHeader
      eyebrow="Pick the decade winner"
      :heading="`The ${name}`"
      :sign="name"
      caption="Decade final"
      :prompt="`You kept ${count} films from the ${name}. Tap the best one.`"
      :active="active"
    />
    <div class="decade__posters" role="group" :aria-label="`Your films from the ${name}`">
      <button
        v-for="film in decade.keepers"
        :key="film.id"
        type="button"
        class="decade__film film-button"
        :class="{
          'film-button--won': lit?.id === film.id,
          'film-button--lost': lit && lit !== film,
        }"
        @click="accept() && light(film)"
      >
        <GamePosterCard :film="film" />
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
}

/* On a wide screen, one row. */
@media (min-width: 900px) {
  .decade {
    --columns: 6;
    --gap: var(--lfs-space-6);
    --card: min(160px, (100vw - 40px - (var(--columns) - 1) * var(--gap)) / var(--columns));

    gap: var(--lfs-space-6);
  }

  .decade--many {
    --columns: 10;
    --gap: min(var(--lfs-space-6), 1.6vw);
    --card: min(104px, (100vw - 40px - (var(--columns) - 1) * var(--gap)) / var(--columns));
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

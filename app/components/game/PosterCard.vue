<script setup lang="ts">
import { CARD_POSTER_SIZES, posterSources } from '#shared/utils/posters'
import type { Film } from '#shared/utils/run'

// Figma's Poster card: a poster in a brass display case with a lamp above. With
// no film it's an empty case, shown while the films load. `taken` empties the case
// while the reveal has its poster.
const props = defineProps<{ film?: Film; taken?: boolean }>()

const poster = computed(() => props.film?.posterPath && posterSources(props.film.posterPath))
const failed = ref(false)
</script>

<template>
  <span class="poster-card" :class="{ 'poster-card--taken': taken }">
    <span class="poster-card__lamp" />
    <span class="poster-card__case">
      <!-- The placeholder art behind it shows until the poster loads, or if it can't. -->
      <img
        v-if="poster && !failed"
        class="poster-card__art"
        :src="poster.src"
        :srcset="poster.srcset"
        :sizes="CARD_POSTER_SIZES"
        alt=""
        @error="failed = true"
      />
    </span>
    <span v-if="film" class="poster-card__title">{{ film.title }}</span>
  </span>
</template>

<style>
.poster-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--lfs-space-2);
  width: 100%;
}

.poster-card__lamp {
  width: 42%;
  height: 5px;
  border-radius: 3px 3px 1px 1px;
  background: var(--lfs-color-decor-brass-light);
}

.poster-card__case {
  position: relative;
  width: 100%;
  padding: var(--lfs-space-1);
  border-radius: var(--lfs-radius-md);
  background: var(--lfs-color-decor-brass-dark);
}

.poster-card__case::before {
  content: '';
  display: block;
  aspect-ratio: 2 / 3;
  border-radius: var(--lfs-radius-sm);
  background: url('/poster-placeholder.svg') center / 100% 100%;
}

.poster-card__art {
  position: absolute;
  inset: var(--lfs-space-1);
  width: calc(100% - 2 * var(--lfs-space-1));
  height: calc(100% - 2 * var(--lfs-space-1));
  border-radius: var(--lfs-radius-sm);
  object-fit: cover;
}

.poster-card--taken .poster-card__case::before {
  background: var(--lfs-color-bg-sunken);
}

.poster-card--taken .poster-card__art {
  visibility: hidden;
}

.poster-card__title {
  width: 100%;
  text-align: left;
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  color: var(--lfs-color-text-primary);
  font-size: var(--lfs-text-label-small-font-size);
  font-weight: var(--lfs-text-label-small-font-weight);
  line-height: var(--lfs-text-label-small-line-height);
  overflow-wrap: break-word;
}

@media (min-width: 900px) {
  .poster-card {
    gap: var(--lfs-space-3);
  }

  .poster-card__title {
    font-size: var(--lfs-text-title-card-font-size);
    font-weight: var(--lfs-text-title-card-font-weight);
    line-height: var(--lfs-text-title-card-line-height);
  }
}
</style>

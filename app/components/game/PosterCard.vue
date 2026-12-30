<script setup lang="ts">
import { posterSources } from '#shared/utils/posters'
import type { Film } from '#shared/utils/run'

// Figma's Poster card: a poster in a brass display case with a lamp above. With
// no film it's an empty case, shown while the films load.
const props = defineProps<{ film?: Film; state?: 'default' | 'tapped' | 'kept' }>()

const poster = computed(() => props.film?.posterPath && posterSources(props.film.posterPath))
const failed = ref(false)
</script>

<template>
  <span class="poster-card" :class="`poster-card--${state ?? 'default'}`">
    <span class="poster-card__lamp" />
    <span class="poster-card__case">
      <!-- The placeholder art behind it shows until the poster loads, or if it can't. -->
      <img
        v-if="poster && !failed"
        class="poster-card__art"
        :src="poster.src"
        :srcset="poster.srcset"
        sizes="(min-width: 900px) 152px, 96px"
        alt=""
        @error="failed = true"
      />
      <span v-if="state === 'kept'" class="poster-card__badge lfs-text-caption">
        <GameIcon name="star" />Kept
      </span>
    </span>
    <span v-if="film" class="poster-card__text">
      <span class="poster-card__title">{{ film.title }}</span>
      <span v-if="state && state !== 'default'" class="poster-card__meta lfs-text-caption">
        <template v-if="film.director">
          <span class="poster-card__director">{{ film.director }}</span>&nbsp;·&nbsp;</template
        >{{ film.year }}
      </span>
    </span>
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

.poster-card__text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  width: 100%;
  text-align: left;
}

.poster-card__title {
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

.poster-card__meta {
  display: flex;
  color: var(--lfs-color-text-secondary);
  white-space: nowrap;
}

/* A long list of directors is cut short, so the year always shows. */
.poster-card__director {
  overflow: hidden;
  text-overflow: ellipsis;
}

.poster-card--tapped .poster-card__case {
  background: var(--lfs-color-decor-brass);
}

.poster-card--kept .poster-card__case {
  background: var(--lfs-color-decor-brass-light);
}

.poster-card--tapped .poster-card__lamp,
.poster-card--tapped .poster-card__case,
.poster-card--kept .poster-card__lamp,
.poster-card--kept .poster-card__case {
  box-shadow: var(--lfs-shadow-glow-spotlight);
}

.poster-card__badge {
  position: absolute;
  top: var(--lfs-space-2);
  left: var(--lfs-space-2);
  display: flex;
  align-items: center;
  gap: var(--lfs-space-1);
  padding: var(--lfs-space-1) var(--lfs-space-2);
  border-radius: var(--lfs-radius-full);
  background: var(--lfs-color-bg-brass);
  color: var(--lfs-color-text-on-brass);
}

.poster-card__badge .game-icon {
  width: 12px;
  height: 12px;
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

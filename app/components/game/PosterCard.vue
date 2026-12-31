<script setup lang="ts">
import { CARD_POSTER_SIZES, posterSources } from '#shared/utils/posters'
import type { Film } from '#shared/utils/run'

// Figma's Poster card: a poster in a brass display case with a lamp above. With
// no film it's an empty case, shown while the films load. `taken` empties the case
// while the reveal has its poster. A `badge` marks a winner, in full light.
const props = defineProps<{
  film?: Film
  taken?: boolean
  badge?: string
  /** Show the director and year under the title. */
  credit?: boolean
  /** Makes the card look like a button, with this word on it. `won` turns it to a star. */
  action?: string
  won?: boolean
  /** The card is as wide on a phone as on a wide screen. */
  large?: boolean
  /** Just the poster in its case, with no lamp or words, for the film card. */
  bare?: boolean
}>()

const poster = computed(() => props.film?.posterPath && posterSources(props.film.posterPath))
const sizes = computed(() => {
  if (props.bare) return '(min-width: 900px) 216px, 108px'
  return props.large ? '152px' : CARD_POSTER_SIZES
})
const failed = ref(false)
</script>

<template>
  <span
    class="poster-card"
    :class="{
      'poster-card--taken': taken,
      'poster-card--lit': badge,
      'poster-card--large': large,
      'poster-card--action': action,
    }"
  >
    <span v-if="!bare" class="poster-card__lamp" />
    <span class="poster-card__case">
      <!-- The placeholder art behind it shows until the poster loads, or if it can't. -->
      <img
        v-if="poster && !failed"
        class="poster-card__art"
        :src="poster.src"
        :srcset="poster.srcset"
        :sizes="sizes"
        alt=""
        @error="failed = true"
      />
      <!-- Drawn art in place of a film's poster, for the tutorial. -->
      <slot />
      <span v-if="badge" class="poster-card__badge lfs-text-caption">
        <GameIcon name="star" />{{ badge }}
      </span>
      <span v-if="action" class="poster-card__action lfs-text-label-small">
        <GameIcon v-if="won" name="star" /><template v-else>{{ action }}</template>
      </span>
    </span>
    <span v-if="film && !bare" class="poster-card__words">
      <span class="poster-card__title">{{ film.title }}</span>
      <span v-if="credit" class="poster-card__credit lfs-text-caption">
        {{ film.director ? `${film.director} · ${film.year}` : film.year }}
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

.poster-card--taken .poster-card__case::before {
  background: var(--lfs-color-bg-sunken);
}

.poster-card--taken .poster-card__art {
  visibility: hidden;
}

.poster-card--lit .poster-card__case {
  background: var(--lfs-color-decor-brass-light);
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

.poster-card__action {
  position: absolute;
  bottom: -12px;
  left: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 52px;
  height: 24px;
  padding: 0 var(--lfs-space-3);
  border: var(--lfs-border-heavy) solid var(--lfs-color-bg-canvas);
  border-radius: var(--lfs-radius-full);
  background: var(--lfs-color-bg-brass);
  color: var(--lfs-color-text-on-brass);
  font-weight: 600;
  transform: translateX(-50%);
}

.poster-card__action .game-icon {
  width: 14px;
  height: 14px;
}

/* It leaves with the poster. */
.poster-card--taken .poster-card__action {
  visibility: hidden;
}

/* Room for the half of it that hangs below the poster. */
.poster-card--action .poster-card__words {
  margin-top: 10px;
}

.poster-card--large .poster-card__action {
  bottom: -18px;
  min-width: 88px;
  height: 36px;
  font-size: var(--lfs-text-label-button-font-size);
}

.poster-card--large.poster-card--action .poster-card__words {
  margin-top: 14px;
}

.poster-card__words {
  width: 100%;
  text-align: left;
}

.poster-card__credit {
  display: block;
  color: var(--lfs-color-text-secondary);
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

.poster-card--large .poster-card__title {
  font-size: var(--lfs-text-title-card-font-size);
  font-weight: var(--lfs-text-title-card-font-weight);
  line-height: var(--lfs-text-title-card-line-height);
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

/* A card inside a button, for a film to pick: the lamp comes on under the mouse, the one picked lights up, and
   the rest go dark. */
.film-button {
  display: flex;
  align-items: flex-start;
  min-width: 0;
  padding: 0;
  border: 0;
  border-radius: var(--lfs-radius-md);
  background: none;
  font: inherit;
  cursor: pointer;
  transition:
    opacity 200ms ease-out,
    transform 240ms cubic-bezier(0.2, 0, 0.2, 1);
}

.film-button:focus-visible {
  box-shadow: none;
}

.film-button:focus-visible .poster-card__case {
  box-shadow: var(--lfs-shadow-glow-focus);
}

@media (hover: hover) {
  .film-button:hover {
    transform: translateY(-6px) scale(1.04);
  }

  /* The rest step back, but stay bright enough to read. */
  :has(> .film-button:hover) > .film-button:not(:hover) {
    opacity: 0.75;
  }

  .film-button:hover .poster-card__case {
    background: var(--lfs-color-decor-brass-light);
    animation: none;
  }

  .film-button:hover .poster-card__action {
    background: var(--lfs-color-decor-brass-light);
  }

  .film-button:hover .poster-card__lamp,
  .film-button:hover:not(:focus-visible) .poster-card__case {
    box-shadow: var(--lfs-shadow-glow-spotlight);
  }
}

.film-button:active .poster-card__case,
.film-button.film-button--won .poster-card__case {
  background: var(--lfs-color-decor-brass-light);
  box-shadow: var(--lfs-shadow-glow-spotlight);
}

.film-button.film-button--won {
  opacity: 1;
  transform: scale(1.06);
}

.film-button.film-button--won .poster-card__action {
  background: var(--lfs-color-decor-brass-light);
}

:is(.decade, .match) .film-button.film-button--lost {
  opacity: 0.25;
  transform: scale(0.95);
}

@media (prefers-reduced-motion: reduce) {
  .film-button:hover,
  .film-button.film-button--won,
  :is(.decade, .match) .film-button.film-button--lost {
    transform: none;
  }
}
</style>

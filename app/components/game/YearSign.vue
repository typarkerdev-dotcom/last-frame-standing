<script setup lang="ts">
// Figma's Year sign: a velvet panel in a ring of brass bulbs. Every size in it
// is the Figma component's, times --sign-scale.
withDefaults(
  defineProps<{
    text: string | number
    caption?: string
    /** For a word longer than a year. */
    wide?: boolean
    /** `p` where the screen has another heading. */
    tag?: 'h1' | 'p'
  }>(),
  { caption: 'Now showing', tag: 'h1' },
)
</script>

<template>
  <component
    :is="tag"
    :tabindex="tag === 'h1' ? -1 : undefined"
    class="year-sign"
    :class="{ 'year-sign--wide': wide }"
  >
    <svg class="year-sign__bulbs" aria-hidden="true"><rect width="100%" height="100%" /></svg>
    <span class="year-sign__panel">
      <span class="year-sign__caption">{{ caption }}</span>{{ ' ' }}
      <span class="year-sign__year">{{ text }}</span>
    </span>
  </component>
</template>

<style>
.year-sign {
  --sign-scale: 0.75;

  position: relative;
  flex: none;
  width: calc(var(--sign-width, 260px) * var(--sign-scale));
  margin: 0;
  padding: calc(18px * var(--sign-scale));
  overflow: hidden;
  border-radius: calc(12px * var(--sign-scale));
  background: var(--lfs-color-bg-surface);
  font-family: var(--lfs-font-display);
  letter-spacing: 0;
}

.year-sign--wide {
  --sign-width: 350px;
}

.year-sign__bulbs {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

/* Round dashes centered on the edge; the sign clips their outer half. */
.year-sign__bulbs rect {
  rx: calc(12px * var(--sign-scale));
  fill: none;
  stroke: var(--lfs-color-decor-brass-light);
  stroke-width: calc(12px * var(--sign-scale));
  stroke-linecap: round;
  stroke-dasharray: calc(0.1px * var(--sign-scale)) calc(13px * var(--sign-scale));
}

.year-sign__panel {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: calc(12px * var(--sign-scale)) calc(20px * var(--sign-scale))
    calc(16px * var(--sign-scale));
  border-radius: calc(8px * var(--sign-scale));
  background: var(--lfs-color-bg-velvet);
}

.year-sign__caption {
  text-transform: uppercase;
  color: var(--lfs-color-text-brass-light);
  font-size: calc(var(--lfs-text-label-marquee-font-size) * var(--sign-scale));
  font-weight: var(--lfs-text-label-marquee-font-weight);
  line-height: var(--lfs-text-label-marquee-line-height);
  letter-spacing: var(--lfs-text-label-marquee-letter-spacing);
}

.year-sign__year {
  text-transform: none;
  color: var(--lfs-color-text-on-velvet);
  font-size: calc(var(--lfs-text-display-year-font-size) * var(--sign-scale));
  font-weight: var(--lfs-text-display-year-font-weight);
  line-height: var(--lfs-text-display-year-line-height);
}

@media (min-width: 900px) and (min-height: 890px) {
  .year-sign {
    --sign-scale: 1.6;
  }
}

/* Too small for the caption to read, so only the year shows. */
@media (max-width: 899px) and (max-height: 809px), (min-width: 900px) and (max-height: 739px) {
  .year-sign {
    --sign-scale: 0.6;
  }

  .year-sign__caption {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
}

@media (max-width: 899px) and (max-height: 645px) {
  .year-sign {
    --sign-scale: 0.39;
  }
}
</style>

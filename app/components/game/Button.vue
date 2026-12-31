<script setup lang="ts">
import { NuxtLink } from '#components'

// Figma's Button. Primary is brass and cut like a ticket, one per screen. It's a link that
// looks the same with `to`, another screen, or `href`, which loads the page afresh.
withDefaults(
  defineProps<{
    variant?: 'primary' | 'secondary'
    type?: 'button' | 'submit'
    to?: string
    href?: string
  }>(),
  { variant: 'primary', type: 'button', to: undefined, href: undefined },
)
</script>

<template>
  <component
    :is="to ? NuxtLink : href ? 'a' : 'button'"
    v-bind="to ? { to } : href ? { href } : { type }"
    class="game-button lfs-text-label-button"
    :class="`game-button--${variant}`"
  >
    <slot />
  </component>
</template>

<style>
.game-button {
  position: relative;
  display: flex;
  flex: 1 0 0;
  align-items: center;
  justify-content: center;
  gap: var(--lfs-space-2);
  min-width: 0;
  height: 52px;
  padding: 0 var(--lfs-space-3);
  border: 0;
  border-radius: var(--lfs-radius-md);
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
}

.game-button:focus-visible {
  border-radius: var(--lfs-radius-md);
}

.game-button--primary,
.game-button--primary:hover {
  background: var(--lfs-color-bg-brass);
  color: var(--lfs-color-text-on-brass);
}

/* The ticket notches: canvas-colored half circles cut into each end. */
.game-button--primary::before,
.game-button--primary::after {
  content: '';
  position: absolute;
  top: calc(50% - 8px);
  width: 8px;
  height: 16px;
  background: var(--lfs-color-bg-canvas);
}

.game-button--primary::before {
  left: 0;
  border-radius: 0 8px 8px 0;
}

.game-button--primary::after {
  right: 0;
  border-radius: 8px 0 0 8px;
}

.game-button--primary:hover {
  background: var(--lfs-color-bg-brass-hover);
}

.game-button--primary:active {
  background: var(--lfs-color-bg-brass-pressed);
}

.game-button--primary:disabled {
  background: var(--lfs-color-bg-disabled);
  color: var(--lfs-color-text-disabled);
}

.game-button--secondary {
  border: var(--lfs-border-thick) solid var(--lfs-color-border-brass);
  background: none;
  color: var(--lfs-color-text-primary);
}

.game-button--secondary:hover {
  background: var(--lfs-color-bg-raised);
}

.game-button--secondary:active {
  background: var(--lfs-color-bg-velvet-shadow);
}

.game-button--secondary:disabled {
  border-color: var(--lfs-color-border-subtle);
  background: none;
  color: var(--lfs-color-text-disabled);
}

/* Windows high contrast mode drops the brass, so the edge is all that says it's a button. */
@media (forced-colors: active) {
  .game-button {
    border: var(--lfs-border-thick) solid;
  }
}

.game-button:disabled {
  cursor: default;
}
</style>

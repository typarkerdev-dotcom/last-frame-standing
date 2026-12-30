<script setup lang="ts">
// Figma's Button. Primary is brass and cut like a ticket, one per screen.
// Quiet isn't in Figma: plain text, for a small way back such as Undo.
withDefaults(
  defineProps<{ variant?: 'primary' | 'secondary' | 'quiet'; type?: 'button' | 'submit' }>(),
  {
    variant: 'primary',
    type: 'button',
  },
)
</script>

<template>
  <button :type="type" class="game-button lfs-text-label-button" :class="`game-button--${variant}`">
    <slot />
  </button>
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
  white-space: nowrap;
  cursor: pointer;
}

.game-button:focus-visible {
  border-radius: var(--lfs-radius-md);
}

.game-button--primary {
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

.game-button--quiet {
  background: none;
  color: var(--lfs-color-text-secondary);
}

.game-button--quiet:hover,
.game-button--quiet:active {
  color: var(--lfs-color-text-primary);
}

.game-button:disabled {
  cursor: default;
}
</style>

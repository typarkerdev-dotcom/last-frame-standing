<script setup lang="ts">
import { formatBudget } from '#shared/utils/budget'

// Figma's Ticket stub, showing what a film cost to make. Every size in it is the
// Figma component's, times --ticket-scale.
defineProps<{ budgetUsd: number | null }>()
</script>

<template>
  <span class="ticket-stub">
    <span class="ticket-stub__admit" aria-hidden="true">Admit one</span>
    <span class="ticket-stub__body">
      <span class="ticket-stub__label">Budget</span>
      <span class="ticket-stub__value">{{ formatBudget(budgetUsd) }}</span>
    </span>
  </span>
</template>

<style>
.ticket-stub {
  --ticket-scale: 1.35;

  position: relative;
  display: flex;
  flex: none;
  align-items: center;
  overflow: hidden;
  border: var(--lfs-border-thin) solid var(--lfs-color-border-brass);
  border-radius: var(--lfs-radius-sm);
  background: var(--lfs-color-bg-surface);
  white-space: nowrap;
}

/* The notches: canvas-colored circles over each end, cut off by the ticket's edge. */
.ticket-stub::before,
.ticket-stub::after {
  content: '';
  position: absolute;
  top: 50%;
  width: calc(14px * var(--ticket-scale));
  height: calc(14px * var(--ticket-scale));
  border: var(--lfs-border-thin) solid var(--lfs-color-border-brass);
  border-radius: 50%;
  background: var(--lfs-color-bg-canvas);
}

.ticket-stub::before {
  left: 0;
  translate: -50% -50%;
}

.ticket-stub::after {
  right: 0;
  translate: 50% -50%;
}

.ticket-stub__admit {
  padding: 0 calc(16px * var(--ticket-scale));
  color: var(--lfs-color-text-brass);
  font-size: calc(var(--lfs-text-caption-font-size) * var(--ticket-scale));
}

.ticket-stub__body {
  display: flex;
  flex-direction: column;
  gap: calc(4px * var(--ticket-scale));
  margin: calc(8px * var(--ticket-scale)) 0;
  padding: calc(4px * var(--ticket-scale)) calc(20px * var(--ticket-scale));
  border-left: var(--lfs-border-thin) dashed var(--lfs-color-border-brass);
}

.ticket-stub__label {
  color: var(--lfs-color-text-brass);
  font-size: calc(var(--lfs-text-label-eyebrow-font-size) * var(--ticket-scale));
  font-weight: var(--lfs-text-label-eyebrow-font-weight);
  line-height: var(--lfs-text-label-eyebrow-line-height);
  letter-spacing: var(--lfs-text-label-eyebrow-letter-spacing);
  text-transform: var(--lfs-text-label-eyebrow-text-transform);
}

.ticket-stub__value {
  color: var(--lfs-color-text-primary);
  font-family: var(--lfs-text-heading-h3-font-family);
  font-size: calc(var(--lfs-text-heading-h3-font-size) * var(--ticket-scale));
  font-weight: var(--lfs-text-heading-h3-font-weight);
  line-height: var(--lfs-text-heading-h3-line-height);
  letter-spacing: var(--lfs-text-heading-h3-letter-spacing);
  text-transform: var(--lfs-text-heading-h3-text-transform);
}
</style>

<script setup lang="ts">
import type { Film } from '#shared/utils/run'

// Figma's Keeper row: one year of a finished run, with the film kept, or muted if
// the year was skipped.
defineProps<{ year: number; film: Film | null }>()
</script>

<template>
  <li class="keeper-row" :class="{ 'keeper-row--skipped': !film }">
    <span class="keeper-row__year lfs-text-label-small">{{ year }}</span>
    <span v-if="film" class="keeper-row__words">
      <span class="keeper-row__title lfs-text-title-card">{{ film.title }}</span>
      <span v-if="film.director" class="keeper-row__note lfs-text-body-s">{{ film.director }}</span>
    </span>
    <span v-else class="keeper-row__note lfs-text-body-s">Skipped</span>
  </li>
</template>

<style>
.keeper-row {
  display: flex;
  align-items: center;
  gap: var(--lfs-space-3);
  padding: var(--lfs-space-2) 0;
}

.keeper-row__year {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 36px;
  border: var(--lfs-border-thin) solid var(--lfs-color-border-brass);
  border-radius: var(--lfs-radius-sm);
  background: var(--lfs-color-bg-velvet-deep);
  color: var(--lfs-color-text-primary);
}

.keeper-row--skipped .keeper-row__year {
  border: var(--lfs-border-thin) dashed var(--lfs-color-border-subtle);
  background: none;
  color: var(--lfs-color-text-muted);
}

.keeper-row__words {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  overflow-wrap: break-word;
}

.keeper-row__title {
  color: var(--lfs-color-text-primary);
}

.keeper-row__note {
  color: var(--lfs-color-text-muted);
}
</style>

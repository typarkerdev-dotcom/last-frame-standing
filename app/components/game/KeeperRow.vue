<script setup lang="ts">
import type { Film } from '#shared/utils/run'

// Figma's Keeper row: one year of a finished run, with the film kept, or muted if
// the year was skipped. A film kept is a button that opens its card.
defineProps<{ year: number; film: Film | null }>()
const emit = defineEmits<{ open: [button: HTMLElement] }>()
</script>

<template>
  <li class="keeper-row" :class="{ 'keeper-row--skipped': !film }">
    <button
      v-if="film"
      type="button"
      class="keeper-row__film"
      aria-haspopup="dialog"
      @click="emit('open', $event.currentTarget as HTMLElement)"
    >
      <span class="keeper-row__year lfs-text-label-small">{{ year }}</span>
      <span class="keeper-row__words">
        <span class="keeper-row__title lfs-text-title-card">{{ film.title }}</span>
        <span v-if="film.director" class="keeper-row__director lfs-text-body-s">
          {{ film.director }}
        </span>
      </span>
      <GameIcon name="chevron-right" />
    </button>
    <template v-else>
      <span class="keeper-row__year lfs-text-label-small">{{ year }}</span>
      <span class="keeper-row__note lfs-text-body-s">Skipped</span>
    </template>
  </li>
</template>

<style>
.keeper-row--skipped,
.keeper-row__film {
  display: flex;
  align-items: center;
  gap: var(--lfs-space-3);
  padding: var(--lfs-space-2) 0;
}

/* It reaches past the words on each side, so the highlight has room around them. */
.keeper-row__film {
  width: calc(100% + 2 * var(--lfs-space-2));
  margin-inline: calc(-1 * var(--lfs-space-2));
  padding-inline: var(--lfs-space-2);
  border: 0;
  border-radius: var(--lfs-radius-md);
  background: none;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.keeper-row__film:hover {
  background: var(--lfs-color-bg-raised);
}

.keeper-row__film:focus-visible {
  border-radius: var(--lfs-radius-md);
}

.keeper-row__film .game-icon {
  color: var(--lfs-color-text-brass);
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

.keeper-row__director {
  color: var(--lfs-color-text-secondary);
}

.keeper-row__note {
  color: var(--lfs-color-text-muted);
}
</style>

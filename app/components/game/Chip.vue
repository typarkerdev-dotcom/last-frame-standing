<script setup lang="ts">
// Figma's Genre chip: one choice in a row of radio buttons.
defineProps<{ name: string; value: string }>()
const chosen = defineModel<string>()
</script>

<template>
  <label class="chip lfs-text-label-small">
    <input v-model="chosen" class="chip__radio" type="radio" :name="name" :value="value" />
    <GameIcon v-if="value === chosen" name="check" />
    <slot />
  </label>
</template>

<style>
.chip {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--lfs-space-2);
  height: 40px;
  padding: 0 calc(var(--lfs-space-4) - var(--lfs-border-thick));
  border: var(--lfs-border-thick) solid var(--lfs-color-border-default);
  border-radius: var(--lfs-radius-full);
  color: var(--lfs-color-text-secondary);
}

.chip:has(:checked) {
  border-color: var(--lfs-color-border-brass);
  background: var(--lfs-color-bg-velvet-deep);
  color: var(--lfs-color-text-primary);
}

.chip:has(:focus-visible) {
  outline: var(--lfs-border-thick) solid transparent;
  box-shadow: var(--lfs-shadow-glow-focus);
}

/* Covers the chip, unseen, so clicks and the keyboard work as usual. */
.chip__radio {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  opacity: 0;
  cursor: pointer;
}

.chip .game-icon {
  width: 16px;
  height: 16px;
  color: var(--lfs-color-text-brass);
}
</style>

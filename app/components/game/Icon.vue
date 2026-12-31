<script setup lang="ts">
// Outline icons from the Figma Components page. They take the text color around them.
const paths = {
  check: 'M20 6L9 17L4 12',
  'chevron-down': 'M6 9L12 15L18 9',
  'chevron-left': 'M15 18L9 12L15 6',
  'chevron-right': 'M9 6L15 12L9 18',
  close: 'M6 6L18 18M18 6L6 18',
  help: 'M21.5 12A9.5 9.5 0 1 1 2.5 12A9.5 9.5 0 0 1 21.5 12ZM9.3 9.2A2.8 2.8 0 0 1 14.7 10.1C14.7 11.9 12 12.5 12 13.8M12 16.9H12.01',
  info: 'M21.5 12A9.5 9.5 0 1 1 2.5 12A9.5 9.5 0 0 1 21.5 12ZM12 16.5V11.5M12 7.5H12.01',
  play: 'M7 4.5L19 12L7 19.5V4.5Z',
  star: 'M12 2.5L14.9 8.4L21.5 9.4L16.7 14L17.8 20.5L12 17.4L6.2 20.5L7.3 14L2.5 9.4L9.1 8.4L12 2.5Z',
}

defineProps<{ name: keyof typeof paths }>()
</script>

<template>
  <svg class="game-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      :d="paths[name]"
      stroke="currentColor"
      stroke-width="1.75"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
</template>

<style>
.game-icon {
  flex: none;
  width: 18px;
  height: 18px;
}
</style>

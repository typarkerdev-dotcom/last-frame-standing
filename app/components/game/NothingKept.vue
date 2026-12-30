<script setup lang="ts">
// The end of a run with every year skipped.
const props = defineProps<{ active: boolean; news: string }>()
useScreenFocus(useTemplateRef<HTMLElement>('screen'), () => props.active)
</script>

<template>
  <div ref="screen" class="game-message">
    <h1 tabindex="-1" aria-describedby="nothing-kept-news nothing-kept-line">That's every year</h1>
    <p id="nothing-kept-news" class="sr-only">{{ news }}</p>
    <p id="nothing-kept-line">You didn't keep any films, so there's nothing to face off.</p>
  </div>
</template>

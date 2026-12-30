<script setup lang="ts">
import { placeOf } from '#shared/utils/place'
import type { Run } from '#shared/utils/run'

// What the start sheet shows first when there's an unfinished run: carry on, or
// set up a new one. Nothing is thrown away until the new run starts.
const props = defineProps<{ run: Run }>()
const emit = defineEmits<{ continue: []; startOver: [] }>()

const kept = computed(() => {
  const { length } = props.run.keepers
  if (length === 0) return 'No films kept yet'
  return length === 1 ? '1 film kept' : `${length} films kept`
})
useScreenFocus(useTemplateRef<HTMLElement>('screen'))
/** The last few films, newest first. */
const latest = computed(() => props.run.keepers.slice(-3).reverse())
</script>

<template>
  <main ref="screen" class="start">
    <div class="start__card">
      <div class="start__body">
        <div>
          <p class="start__eyebrow lfs-text-label-eyebrow">Welcome back</p>
          <h1 class="start__heading" tabindex="-1" aria-describedby="continue-where">
            Continue your run?
          </h1>
          <p id="continue-where" class="start__lede">
            {{ run.track.name }} · {{ placeOf(run).status }} · {{ kept }}
          </p>
        </div>
        <div v-if="latest.length > 0" class="continue__films" role="group" aria-label="Kept last">
          <GamePosterCard v-for="film in latest" :key="film.id" :film="film" />
        </div>
        <p class="start__help lfs-text-caption">
          If you start over, this run stays saved until you press Play on a new one.
        </p>
      </div>

      <div class="start__actions game-actions">
        <GameButton variant="secondary" @click="emit('startOver')">Start over</GameButton>
        <GameButton @click="emit('continue')">Continue<GameIcon name="play" /></GameButton>
      </div>
    </div>
  </main>
</template>

<style>
.continue__films {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 104px));
  gap: var(--lfs-space-4);
}
</style>

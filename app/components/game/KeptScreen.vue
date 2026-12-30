<script setup lang="ts">
import type { Film } from '#shared/utils/run'

// A plain stand-in for the after-pick reveal: the kept film and the way on. The
// spotlight and the budget ticket from the Figma design come with SCRUM-56.
defineProps<{ film: Film; nextYear: number | null }>()
const emit = defineEmits<{ next: [] }>()

const heading = useTemplateRef<HTMLElement>('heading')
onMounted(() => heading.value?.focus({ preventScroll: true }))
</script>

<template>
  <main class="kept">
    <h1 ref="heading" class="kept__film" tabindex="-1">
      <GamePosterCard :film="film" state="kept" />
    </h1>
    <div class="game-actions kept__actions">
      <GameButton @click="emit('next')">
        {{ nextYear ? `Next year: ${nextYear}` : 'Finish the run' }}
      </GameButton>
    </div>
  </main>
</template>

<style>
.kept {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
}

.kept__film {
  width: 160px;
  margin: auto;
  padding: var(--lfs-space-4) 0;
  font-family: var(--lfs-font-body);
  letter-spacing: 0;
  text-transform: none;
}

.kept__actions {
  align-self: stretch;
}
</style>

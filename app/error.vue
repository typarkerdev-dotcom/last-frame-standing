<script setup lang="ts">
import type { NuxtError } from '#app'
import { canContinue } from '#shared/utils/saved-run'

// Any address the game doesn't have, and any crash, ends up here in place of Nuxt's own page.
const props = defineProps<{ error: NuxtError }>()

const notFound = computed(() => props.error.statusCode === 404)
const heading = computed(() => (notFound.value ? 'Page not found' : 'Something went wrong'))
useHead({ title: () => `${heading.value} · Last Frame Standing` })

// Only the browser knows about a saved run, so the server's page leaves this out.
const run = useRun()
const saved = ref(false)

onMounted(() => (saved.value = canContinue(run.value)))
useScreenFocus(useTemplateRef<HTMLElement>('top'))
</script>

<template>
  <div>
    <GameShell>
      <main class="game-message">
        <header ref="top" class="oops">
          <GameYearSign tag="p" caption="Not showing" :text="notFound ? '404' : 'Oops'" />
          <h1 class="oops__heading" tabindex="-1" aria-describedby="oops-line">{{ heading }}</h1>
          <p id="oops-line" class="oops__line">
            {{
              notFound
                ? "There's nothing at this address. The link may be old or mistyped."
                : 'The game hit a problem it couldn’t get past.'
            }}
            <template v-if="saved">Your run is saved, so you can carry on from the start.</template>
          </p>
        </header>
        <!-- A full page load, so nothing from the crash is left behind. -->
        <GameButton :href="useRuntimeConfig().app.baseURL">Back to the start</GameButton>
      </main>
    </GameShell>
    <SiteFooter />
  </div>
</template>

<style>
.oops {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--lfs-space-3);
}

.oops__heading,
.oops__line {
  margin: 0;
}

.oops__line {
  max-width: 26rem;
  color: var(--lfs-color-text-secondary);
}
</style>

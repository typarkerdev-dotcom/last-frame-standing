<script setup lang="ts">
import {
  currentYear,
  followingYear,
  keepFilm,
  leaveReveal,
  skipYear,
  type Film,
} from '#shared/utils/run'
import { createTapGuard } from '#shared/utils/tap-guard'

definePageMeta({
  // There's nothing to show without a run, so go and set one up.
  middleware: () => {
    if (!useRun().value) return navigateTo('/')
  },
})

const run = useRun()
const year = computed(() => (run.value ? currentYear(run.value) : 0))
const yearNumber = computed(() => (run.value ? run.value.yearIndex + 1 : 0))
const yearCount = computed(() => run.value?.years.length ?? 1)
const finished = computed(() => run.value?.step === 'finished')
const lastKept = computed(() => run.value?.keepers.at(-1))
const keptCount = computed(() => run.value?.keepers.length ?? 0)

useHead({
  title: () => `${finished.value ? 'Run finished' : year.value} · Last Frame Standing`,
})

// A double tap must not skip two years or pass the kept film.
const taps = createTapGuard()

function keep(film: Film) {
  if (run.value && taps.accept()) run.value = keepFilm(run.value, film)
}
function skip() {
  if (run.value && taps.accept()) run.value = skipYear(run.value)
}
function next() {
  if (run.value && taps.accept()) run.value = leaveReveal(run.value)
}
function startOver() {
  if (taps.accept()) return navigateTo('/')
}
</script>

<template>
  <GameShell
    v-if="run"
    :status="finished ? 'Run finished' : `Year ${yearNumber} of ${yearCount}`"
    :progress="yearNumber / yearCount"
  >
    <GamePickScreen
      v-if="run.step === 'pick'"
      :key="year"
      :track="run.track.slug"
      :year="year"
      @keep="keep"
      @skip="skip"
    />
    <GameKeptScreen
      v-else-if="run.step === 'kept' && lastKept"
      :film="lastKept"
      :next-year="followingYear(run)"
      @next="next"
    />
    <!-- Decade finals and the gauntlet (SCRUM-61) take over from here. -->
    <main v-else class="game-message">
      <h1>That's every year</h1>
      <p>You kept {{ keptCount }} {{ keptCount === 1 ? 'film' : 'films' }}.</p>
      <GameButton @click="startOver">Start a new run</GameButton>
    </main>
  </GameShell>
</template>

<script setup lang="ts">
import {
  currentYear,
  followingYear,
  keepFilm,
  leaveReveal,
  skipYear,
  undoableFilm,
  undoPick,
  type Film,
} from '#shared/utils/run'
import { formatBudget } from '#shared/utils/budget'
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
const revealed = computed(() => (run.value?.step === 'kept' ? lastKept.value : undefined))
// During a reveal the next year is already there behind it, loading its films.
const pickYear = computed(() => {
  if (!run.value || finished.value) return null
  return revealed.value ? followingYear(run.value) : year.value
})
const undoable = computed(() => run.value && undoableFilm(run.value))
const keptCount = computed(() => run.value?.keepers.length ?? 0)

useHead({
  title: () => `${finished.value ? 'Run finished' : year.value} · Last Frame Standing`,
})

// A double tap must not count as two moves.
const taps = createTapGuard()

function keep(film: Film) {
  if (run.value && taps.accept()) run.value = keepFilm(run.value, film)
}
function skip() {
  if (run.value && taps.accept()) run.value = skipYear(run.value)
}
function undo() {
  if (run.value && taps.accept()) run.value = undoPick(run.value)
}
function endReveal() {
  if (!run.value) return
  run.value = leaveReveal(run.value)
  // A tap meant for the reveal must not pick a film from the year behind it.
  taps.pause()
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
      v-if="pickYear"
      :key="pickYear"
      :track="run.track.slug"
      :year="pickYear"
      :active="!revealed"
      :undoable="undoable"
      @keep="keep"
      @skip="skip"
      @undo="undo"
    />
    <!-- Decade finals and the gauntlet (SCRUM-61) take over from here. -->
    <main v-else-if="finished" class="game-message">
      <h1>That's every year</h1>
      <p>You kept {{ keptCount }} {{ keptCount === 1 ? 'film' : 'films' }}.</p>
      <GameButton @click="startOver">Start a new run</GameButton>
      <GameButton v-if="undoable" variant="quiet" @click="undo">
        Undo {{ undoable.year }} pick
      </GameButton>
    </main>

    <Transition name="reveal">
      <GameReveal v-if="revealed" :key="revealed.id" :film="revealed" @done="endReveal" />
    </Transition>
    <p class="play__news" aria-live="polite">
      <template v-if="revealed">
        You kept {{ revealed.title
        }}<template v-if="revealed.director">, directed by {{ revealed.director }}</template
        >. Budget: {{ formatBudget(revealed.budgetUsd) }}.
      </template>
    </p>
  </GameShell>
</template>

<style>
/* For screen readers only. */
.play__news {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: 0;
  overflow: hidden;
  clip-path: inset(50%);
}
</style>

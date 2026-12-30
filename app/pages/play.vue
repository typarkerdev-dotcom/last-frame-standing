<script setup lang="ts">
import {
  currentYear,
  keepFilm,
  leaveReveal,
  skipYear,
  undoableFilm,
  undoPick,
  type Film,
  type Run,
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
const revealed = computed(() => (run.value?.step === 'kept' ? run.value.keepers.at(-1) : undefined))
/** Where the picked poster was on the screen. */
const pickedFrom = shallowRef<DOMRect>()
/** Whether the reveal hides the whole screen yet. */
const covered = ref(false)

// The screen behind the reveal: the year just picked from until the reveal covers
// it, then what comes next, so its films load early. Otherwise it's just the run.
const screen = computed<Run | null>(() => {
  if (!run.value || !revealed.value) return run.value
  if (covered.value) return leaveReveal(run.value)
  return { ...run.value, step: 'pick', keepers: run.value.keepers.slice(0, -1) }
})
const year = computed(() => (screen.value ? currentYear(screen.value) : 0))
const yearNumber = computed(() => (screen.value ? screen.value.yearIndex + 1 : 0))
const yearCount = computed(() => screen.value?.years.length ?? 1)
const finished = computed(() => screen.value?.step === 'finished')
const undoable = computed(() => screen.value && undoableFilm(screen.value))
const keptCount = computed(() => screen.value?.keepers.length ?? 0)

useHead({
  title: () => `${finished.value ? 'Run finished' : year.value} · Last Frame Standing`,
})

// A double tap must not count as two moves.
const taps = createTapGuard()

function keep(film: Film, from: DOMRect) {
  if (!run.value || !taps.accept()) return
  pickedFrom.value = from
  covered.value = false
  run.value = keepFilm(run.value, film)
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
// Not right after the pick, or a double tap would never see the reveal.
function skipReveal() {
  if (revealed.value && taps.accept()) endReveal()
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
      v-if="!finished"
      :key="year"
      :track="run.track.slug"
      :year="year"
      :active="!revealed"
      :taken="revealed"
      :undoable="undoable"
      @keep="keep"
      @skip="skip"
      @undo="undo"
    />
    <!-- Decade finals and the gauntlet (SCRUM-61) take over from here. -->
    <main v-else class="game-message" :inert="!!revealed">
      <h1>That's every year</h1>
      <p>You kept {{ keptCount }} {{ keptCount === 1 ? 'film' : 'films' }}.</p>
      <GameButton @click="startOver">Start a new run</GameButton>
      <GameButton v-if="undoable" variant="secondary" @click="undo">
        Undo {{ undoable.year }} pick
      </GameButton>
    </main>

    <Transition name="reveal">
      <GameReveal
        v-if="revealed && pickedFrom"
        :key="revealed.id"
        :film="revealed"
        :from="pickedFrom"
        @covered="covered = true"
        @done="endReveal"
        @skip="skipReveal"
      />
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

<script setup lang="ts">
import {
  currentYear,
  dropYear,
  followingYear,
  keepFilm,
  leaveReveal,
  leftOutLine,
  skipYear,
  undoableYear,
  undoYear,
  type Film,
  type Run,
} from '#shared/utils/run'
import { formatBudget } from '#shared/utils/budget'
import { markCounted } from '#shared/utils/signals'
import { placeOf } from '#shared/utils/place'
import { createTapGuard } from '#shared/utils/tap-guard'

definePageMeta({
  // There's nothing to show without a run. The start sheet says so if there was one.
  middleware: () => {
    if (!useRun().value) return navigateTo(useRunLost().value ? '/start' : '/')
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
const finished = computed(() => screen.value?.step === 'finished')
const leftOut = computed(() => screen.value && leftOutLine(screen.value))
const undoable = computed(() => screen.value && undoableYear(screen.value))

const place = computed(() => (screen.value ? placeOf(screen.value) : { status: '', progress: 0 }))

useHead({
  title: () => `${finished.value ? place.value.status : year.value} · Last Frame Standing`,
})

// A double tap must not count as two moves.
const taps = createTapGuard()

/** A run counts as started once it has films to pick from. */
function countStart() {
  if (!run.value || run.value.counted?.includes('run-started')) return
  countPlay({ signal: 'run-started' })
  run.value = markCounted(run.value, ['run-started'])
}

function loadNextYear() {
  const next = run.value && followingYear(run.value)
  if (run.value && next) loadAhead(run.value.track.slug, next)
}

/** What the last move did. The next screen's heading passes it on to screen readers. */
const news = ref('')

function keep(film: Film, from: DOMRect) {
  if (!run.value || !taps.accept()) return
  pickedFrom.value = from
  covered.value = false
  run.value = keepFilm(run.value, film)
  const by = film.director ? `, directed by ${film.director}` : ''
  news.value = `${film.title}${by}. Budget: ${formatBudget(film.budgetUsd)}.`
}
function skip(seen: boolean) {
  if (!run.value || !taps.accept()) return
  if (seen) countPlay({ signal: 'year-skipped', track: run.value.track.slug, year: year.value })
  news.value = `${year.value} skipped.`
  run.value = skipYear(run.value)
}
function drop() {
  if (!run.value || !taps.accept()) return
  news.value = `${year.value} left out.`
  run.value = dropYear(run.value)
}
function undo() {
  if (!run.value || !taps.accept() || !undoable.value) return
  news.value = `${undoable.value.year} ${undoable.value.move} undone.`
  run.value = undoYear(run.value)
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
</script>

<template>
  <GameShell
    v-if="run"
    :status="place.status"
    :track="finished ? undefined : run.track.name"
    :progress="place.progress"
  >
    <GamePickScreen
      v-if="!finished"
      :key="year"
      :track="run.track.slug"
      :year="year"
      :active="!revealed"
      :taken="revealed"
      :undoable="undoable"
      :left-out="leftOut"
      :news="news"
      @shown="countStart"
      @settled="loadNextYear"
      @keep="keep"
      @skip="skip"
      @drop="drop"
      @restart="navigateTo('/start')"
      @undo="undo"
    />
    <GameFinals
      v-else-if="screen"
      :run="screen"
      :active="!revealed"
      :taps="taps"
      :news="news"
      @update="run = $event"
      @restart="navigateTo('/start')"
      @see-run="navigateTo('/your-run')"
    />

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
    <!-- Short, because the next year cuts it off. The director and budget come with that year's heading. -->
    <p class="sr-only" aria-live="polite">{{ revealed ? `You kept ${revealed.title}.` : '' }}</p>
  </GameShell>
</template>

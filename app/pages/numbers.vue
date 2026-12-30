<script setup lang="ts">
import { PERIODS, share, type Numbers, type Period } from '#shared/utils/numbers'
import type { Signal } from '#shared/utils/signals'

// How the game is doing, for Tyler. Anyone with the address can open it, so it only
// ever shows totals. Nothing in the game links here.
useHead({ title: 'Play numbers · Last Frame Standing' })

const period = ref<Period>('all')
const { data, error, status, refresh } = useFetch<Numbers>('/api/numbers', {
  query: { period },
  timeout: LOAD_TIMEOUT_MS,
})

/** The way through a run, in order. */
const STEPS: { signal: Signal; label: string }[] = [
  { signal: 'run-started', label: 'Runs started' },
  { signal: 'run-finished', label: 'Runs finished' },
  { signal: 'decade-finals-finished', label: 'Decade finals finished' },
  { signal: 'gauntlet-started', label: 'Gauntlets started' },
  { signal: 'gauntlet-completed', label: 'Gauntlets completed' },
]

const started = computed(() => data.value?.totals['run-started'] ?? 0)
const steps = computed(() => {
  const totals = data.value?.totals
  if (!totals) return []
  const longest = Math.max(1, ...STEPS.map(({ signal }) => totals[signal]))
  return STEPS.map(({ signal, label }) => ({
    label,
    count: totals[signal],
    share: share(totals[signal], started.value) ?? '–',
    width: `${(totals[signal] / longest) * 100}%`,
  }))
})
const completed = computed(() => data.value?.totals['gauntlet-completed'] ?? 0)
const replays = computed(() => data.value?.totals['play-again'] ?? 0)

const trackName = (slug: string) =>
  slug
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
const since = computed(() =>
  data.value?.since
    ? new Date(data.value.since).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'UTC',
      })
    : null,
)
const filmAge = computed(() => {
  const days = data.value?.filmDataAgeDays
  if (days === undefined || days === null) return null
  return days === 0 ? 'today' : days === 1 ? 'yesterday' : `${days} days ago`
})
</script>

<template>
  <main class="shell numbers">
    <h1>Play numbers</h1>

    <fieldset class="numbers__periods">
      <legend class="sr-only">Period</legend>
      <GameChip
        v-for="{ value, label } in PERIODS"
        :key="value"
        v-model="period"
        name="period"
        :value="value"
      >
        {{ label }}
      </GameChip>
    </fieldset>

    <div v-if="error" class="numbers__message">
      <p role="alert">The numbers didn't load.</p>
      <GameButton variant="secondary" @click="refresh()">Try again</GameButton>
    </div>
    <p v-else-if="!data" role="status">Loading the numbers…</p>

    <div v-else :aria-busy="status === 'pending'">
      <section>
        <p class="numbers__main">{{ share(completed, started) ?? '–' }}</p>
        <p class="numbers__about">
          <template v-if="started === 0">No runs started in this period yet.</template>
          <template v-else>
            of started runs crowned a film ({{ completed }} of {{ started }}).
          </template>
        </p>
      </section>

      <section>
        <h2>Where players leave</h2>
        <table class="numbers__table">
          <thead>
            <tr>
              <th scope="col">Step</th>
              <th scope="col" class="numbers__figure">Count</th>
              <th scope="col" class="numbers__figure">Of started</th>
            </tr>
          </thead>
          <tbody v-for="step in steps" :key="step.label" class="numbers__step">
            <tr>
              <th scope="row">{{ step.label }}</th>
              <td class="numbers__figure">{{ step.count }}</td>
              <td class="numbers__figure">{{ step.share }}</td>
            </tr>
            <tr aria-hidden="true">
              <td colspan="3">
                <div class="numbers__bar" :style="{ width: step.width }" />
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      <section>
        <h2>Play again</h2>
        <p>
          Pressed {{ replays }} {{ replays === 1 ? 'time' : 'times'
          }}<template v-if="completed"
            >, after {{ completed }} completed
            {{ completed === 1 ? 'gauntlet' : 'gauntlets' }}</template
          >.
        </p>
      </section>

      <section>
        <h2>Most skipped years</h2>
        <p v-if="data.skips.length === 0">No years skipped in this period.</p>
        <template v-else>
          <p>
            {{ data.totals['year-skipped'] }}
            {{ data.totals['year-skipped'] === 1 ? 'skip' : 'skips' }} in all. Later years come up
            in more runs, so they collect more skips.
          </p>
          <table class="numbers__table">
            <thead>
              <tr>
                <th scope="col">Year</th>
                <th scope="col">Genre track</th>
                <th scope="col" class="numbers__figure">Skips</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="skip in data.skips" :key="`${skip.track} ${skip.year}`">
                <th scope="row">{{ skip.year }}</th>
                <td>{{ trackName(skip.track) }}</td>
                <td class="numbers__figure">{{ skip.count }}</td>
              </tr>
            </tbody>
          </table>
        </template>
      </section>

      <p class="numbers__notes lfs-text-body-s">
        <template v-if="since">Counting since {{ since }}, in Pacific time. </template>
        <template v-if="filmAge">Film data last refreshed {{ filmAge }}. </template>
        These are anonymous totals, with nothing about any player.
      </p>
    </div>
  </main>
</template>

<style>
.numbers__periods {
  display: flex;
  flex-wrap: wrap;
  gap: var(--lfs-space-2);
  margin: 0 0 var(--lfs-space-8);
  padding: 0;
  border: 0;
}

.numbers__message {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}

.numbers__message .game-button {
  flex: none;
}

.numbers__main {
  margin: 0;
  font-size: 4rem;
  font-weight: 700;
  line-height: 1;
}

.numbers__about {
  margin: var(--lfs-space-2) 0 0;
  color: var(--lfs-color-text-secondary);
}

.numbers__table {
  width: 100%;
  border-collapse: collapse;
}

.numbers__table :is(th, td) {
  padding: var(--lfs-space-2) var(--lfs-space-3) var(--lfs-space-2) 0;
  font-weight: inherit;
  text-align: left;
}

.numbers__table thead th {
  color: var(--lfs-color-text-secondary);
  font-size: var(--lfs-text-body-s-font-size);
}

.numbers__table .numbers__figure {
  padding-right: 0;
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.numbers__table tbody:not(.numbers__step) tr {
  border-top: var(--lfs-border-thin) solid var(--lfs-color-border-subtle);
}

.numbers__step td[colspan] {
  padding: 0 0 var(--lfs-space-2);
}

.numbers__bar {
  height: 8px;
  border-radius: 0 4px 4px 0;
  background: var(--lfs-color-decor-brass);
}

.numbers__notes {
  margin-top: var(--lfs-space-10);
  color: var(--lfs-color-text-secondary);
}

/* The bars are backgrounds, which Windows high contrast mode drops. */
@media (forced-colors: active) {
  .numbers__bar {
    background: CanvasText;
  }
}
</style>

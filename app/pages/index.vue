<script setup lang="ts">
import { createRun, startYearFor, type Track } from '#shared/utils/run'

useHead({ title: 'Last Frame Standing' })

const { data: tracks, error, refresh } = await useFetch<Track[]>('/api/tracks')

const trackSlug = ref(tracks.value?.[0]?.slug)
const track = computed(
  () => tracks.value?.find((t) => t.slug === trackSlug.value) ?? tracks.value?.[0],
)
const startYear = ref(track.value && startYearFor(track.value))

// Tracks can cover different years, so keep the chosen year only if the new track has it.
watch(track, (next) => {
  if (!next) return
  trackSlug.value = next.slug
  startYear.value = startYearFor(next, startYear.value)
})

const run = useRun()
async function play() {
  if (!track.value || startYear.value === undefined) return
  run.value = createRun(track.value, startYear.value)
  await navigateTo('/play')
}
</script>

<template>
  <GameShell status="New run">
    <main v-if="error || !track" class="game-message">
      <h1>Set up your run</h1>
      <p role="alert">
        {{ error ? "The film list didn't load." : 'No films are loaded yet.' }}
      </p>
      <GameButton variant="secondary" @click="refresh()">Try again</GameButton>
    </main>

    <main v-else class="start">
      <form class="start__card" @submit.prevent="play">
        <div class="start__body">
          <div>
            <p class="start__eyebrow lfs-text-label-eyebrow">Tonight’s program</p>
            <h1 class="start__heading">Set up your run</h1>
            <p class="start__lede">
              Pick a genre track and a start year. Then keep one film from each year.
            </p>
          </div>

          <div class="start__choices">
            <div class="start__field" role="radiogroup" aria-labelledby="track-label">
              <p id="track-label" class="start__label lfs-text-label-small">Genre track</p>
              <div class="start__chips">
                <label v-for="t in tracks" :key="t.slug" class="chip lfs-text-label-small">
                  <input
                    v-model="trackSlug"
                    class="start__radio"
                    type="radio"
                    name="track"
                    :value="t.slug"
                  />
                  <GameIcon v-if="t.slug === trackSlug" name="check" />
                  {{ t.name }}
                </label>
              </div>
            </div>

            <div class="start__field">
              <label for="start-year" class="start__label lfs-text-label-small">Start year</label>
              <div class="select">
                <select
                  id="start-year"
                  v-model="startYear"
                  class="select__field"
                  aria-describedby="start-year-help"
                >
                  <option v-for="year in track.years" :key="year" :value="year">{{ year }}</option>
                </select>
                <GameIcon class="select__chevron" name="chevron-down" />
              </div>
              <p id="start-year-help" class="start__help lfs-text-caption">
                Any year from {{ track.years[0] }} to {{ track.years.at(-1) }}.
              </p>
            </div>
          </div>

          <div class="start__field" role="radiogroup" aria-labelledby="mode-label">
            <p id="mode-label" class="start__label lfs-text-label-small">Mode</p>
            <!-- The only mode in v1. More modes stack here later. -->
            <label class="mode">
              <input class="start__radio" type="radio" name="mode" value="keep-one" checked />
              <span class="mode__dot" />
              <span class="mode__text">
                <span class="lfs-text-title-card">Keep One Per Year</span>
                <span class="mode__about lfs-text-body-s">
                  Keep one film from each year, or skip the year.
                </span>
              </span>
            </label>
          </div>
        </div>

        <div class="start__actions game-actions">
          <GameButton type="submit">Play<GameIcon name="play" /></GameButton>
        </div>
      </form>
    </main>
  </GameShell>
</template>

<style>
.start,
.start__card {
  display: flex;
  flex: 1;
  flex-direction: column;
}

.start__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--lfs-space-6);
  padding: var(--lfs-space-6) var(--lfs-space-5) var(--lfs-space-3);
}

.start__eyebrow {
  margin: 0;
  color: var(--lfs-color-text-brass);
}

.start__heading {
  margin: var(--lfs-space-2) 0;
}

.start__lede {
  margin: 0;
  color: var(--lfs-color-text-secondary);
}

.start__choices {
  display: flex;
  flex-direction: column;
  gap: var(--lfs-space-6);
}

.start__field {
  display: flex;
  flex: 1 0 0;
  flex-direction: column;
  gap: var(--lfs-space-2);
  min-width: 0;
}

.start__label {
  margin: 0;
  color: var(--lfs-color-text-secondary);
}

.start__help {
  margin: 0;
  color: var(--lfs-color-text-muted);
}

.start__chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--lfs-space-2);
}

/* Covers its chip or card, unseen, so clicks and the keyboard work as usual. */
.start__radio {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  opacity: 0;
  cursor: pointer;
}

.chip {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--lfs-space-2);
  height: 40px;
  padding: 0 calc(var(--lfs-space-4) - var(--lfs-border-thick));
  border: var(--lfs-border-thick) solid var(--lfs-color-border-default);
  border-radius: var(--lfs-radius-full);
  color: var(--lfs-color-text-secondary);
}

.chip:has(:checked) {
  border-color: var(--lfs-color-border-brass);
  background: var(--lfs-color-bg-velvet-deep);
  color: var(--lfs-color-text-primary);
}

.chip .game-icon {
  width: 16px;
  height: 16px;
  color: var(--lfs-color-text-brass);
}

.chip:has(:focus-visible),
.mode:has(:focus-visible) {
  box-shadow: var(--lfs-shadow-glow-focus);
}

.select {
  position: relative;
}

.select__field {
  width: 100%;
  height: 52px;
  padding: 0 var(--lfs-space-12) 0 var(--lfs-space-4);
  appearance: none;
  border: var(--lfs-border-thin) solid var(--lfs-color-border-default);
  border-radius: var(--lfs-radius-md);
  background: var(--lfs-color-bg-sunken);
  color: var(--lfs-color-text-primary);
  font: inherit;
  cursor: pointer;
}

.select__field:focus-visible {
  border-color: var(--lfs-color-border-focus);
  border-radius: var(--lfs-radius-md);
}

.select__chevron {
  position: absolute;
  top: 16px;
  right: var(--lfs-space-4);
  width: 20px;
  height: 20px;
  color: var(--lfs-color-text-brass);
  pointer-events: none;
}

.mode {
  position: relative;
  display: flex;
  gap: var(--lfs-space-3);
  padding: calc(var(--lfs-space-4) - var(--lfs-border-thin));
  border: var(--lfs-border-thin) solid var(--lfs-color-border-default);
  border-radius: var(--lfs-radius-md);
  background: var(--lfs-color-bg-surface);
}

.mode:has(:checked) {
  padding: calc(var(--lfs-space-4) - var(--lfs-border-heavy));
  border: var(--lfs-border-heavy) solid var(--lfs-color-border-brass);
  background: var(--lfs-color-bg-velvet-deep);
}

.mode__dot {
  flex: none;
  width: 22px;
  height: 22px;
  border: var(--lfs-border-heavy) solid var(--lfs-color-border-strong);
  border-radius: var(--lfs-radius-full);
}

.mode:has(:checked) .mode__dot {
  border-color: var(--lfs-color-border-brass);
  background: radial-gradient(circle, var(--lfs-color-decor-brass) 4.5px, transparent 5.5px);
}

.mode__text {
  display: flex;
  flex-direction: column;
  gap: var(--lfs-space-1);
}

.mode__about {
  color: var(--lfs-color-text-secondary);
}

@media (min-width: 900px) {
  .start {
    align-items: center;
    justify-content: center;
    padding: var(--lfs-space-6) 0;
  }

  .start__card {
    flex: none;
    gap: var(--lfs-space-6);
    width: 640px;
    padding: var(--lfs-space-10);
    border: var(--lfs-border-thin) solid var(--lfs-color-border-brass);
    border-radius: var(--lfs-radius-lg);
    background: var(--lfs-color-bg-surface);
    box-shadow: var(--lfs-shadow-elevation-2);
  }

  .start__body {
    padding: 0;
  }

  .start__choices {
    flex-direction: row;
  }

  .start__card .start__actions {
    position: static;
    justify-content: flex-end;
    padding: 0;
    border: 0;
    background: none;
  }
}
</style>

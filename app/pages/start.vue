<script setup lang="ts">
import { createRun, currentYear, startYearFor } from '#shared/utils/run'
import { canContinue } from '#shared/utils/saved-run'
import { createTapGuard, type TapGuard } from '#shared/utils/tap-guard'
import { placeOf } from '#shared/utils/place'

// The title screen fades away over this one.
definePageMeta({ pageTransition: { name: 'dissolve' } })

useHead({ title: 'Set up your run · Last Frame Standing' })

const { data: tracks, error, status, refresh } = await useTracks()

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
const lost = useRunLost()

// The server can't see a saved run and draws the form, so the page must start out
// the same in the browser.
const arrived = import.meta.client && !useNuxtApp().isHydrating
const ready = ref(arrived)

// The form shows before the page's scripts are here, so a player on a slow connection can
// have made choices already. Vue puts its own back as it takes over, so note them first.
const form = { track: '', year: 0 }
onBeforeMount(() => {
  if (arrived) return
  form.track = document.querySelector<HTMLInputElement>('input[name="track"]:checked')?.value ?? ''
  form.year = Number(document.querySelector<HTMLSelectElement>('#start-year')?.value)
})

onMounted(() => {
  if (form.track) trackSlug.value = form.track
  if (form.year) startYear.value = form.year
  ready.value = true
  // From another screen, not a fresh page load: that screen's button is gone.
  if (arrived) focusHeading()
})

const heading = useTemplateRef<HTMLElement>('heading')
const focusHeading = () => heading.value?.focus({ preventScroll: true })
async function retry() {
  await refresh()
  await nextTick()
  if (!error.value) focusHeading()
}

const startingOver = ref(false)
const unfinished = computed(() =>
  ready.value && !startingOver.value && canContinue(run.value, tracks.value) ? run.value : null,
)
/** There was a run to carry on, but it can't be played any more. */
const gone = computed(
  () =>
    ready.value &&
    (lost.value || (canContinue(run.value) && !canContinue(run.value, tracks.value))),
)

// Gets the next screen and its films while the player is choosing here.
onNuxtReady(() => preloadRouteComponents('/play'))
watch(
  () => {
    if (!ready.value || !track.value) return null
    const saved = unfinished.value
    if (saved)
      return saved.step === 'pick' ? { of: saved.track.slug, year: currentYear(saved) } : null
    return startYear.value ? { of: track.value.slug, year: startYear.value } : null
  },
  (first) => {
    if (first) onNuxtReady(() => loadAhead(first.of, first.year))
  },
)

// Play sits near where Start over was, so a double tap must not press both.
let taps: TapGuard | undefined
async function startOver() {
  startingOver.value = true
  taps = createTapGuard()
  await nextTick()
  focusHeading()
}

const { seen, markSeen } = useTutorial()
/** The tutorial comes between Play and the first run. */
const tutorial = ref(false)

function play() {
  if (!track.value || startYear.value === undefined || (taps && !taps.accept())) return
  if (seen()) return begin()
  tutorial.value = true
}
function leaveTutorial() {
  markSeen()
  return begin()
}

async function begin() {
  if (!track.value || startYear.value === undefined) return
  lost.value = false
  run.value = createRun(track.value, startYear.value)
  await navigateTo('/play')
}
</script>

<template>
  <GameTutorial v-if="tutorial" @done="leaveTutorial" />

  <GameShell
    v-else
    :status="unfinished ? 'Run saved' : 'New run'"
    :progress="unfinished ? placeOf(unfinished).progress : undefined"
  >
    <GameContinueRun
      v-if="unfinished"
      :run="unfinished"
      @continue="navigateTo('/play')"
      @start-over="startOver"
    />

    <main v-else-if="error || !track" class="game-message">
      <h1 ref="heading" class="start__title" tabindex="-1">Set up your run</h1>
      <!-- Taken away during a retry, so screen readers hear the message again if that fails too. -->
      <p v-if="status === 'pending'" role="status">Loading the film list…</p>
      <p v-else role="alert">
        {{ error ? "The film list didn't load." : 'No films are loaded yet.' }}
      </p>
      <GameButton variant="secondary" @click="retry">Try again</GameButton>
    </main>

    <main v-else class="start">
      <form class="start__card" @submit.prevent="play">
        <div class="start__body">
          <div>
            <p class="start__eyebrow lfs-text-label-eyebrow">Tonight’s program</p>
            <h1 ref="heading" class="start__heading start__title" tabindex="-1">Set up your run</h1>
            <p class="start__lede">
              Pick a genre track and a start year. Then keep one film from each year.
            </p>
            <p v-if="gone" class="start__gone lfs-text-body-s" role="status">
              Your last run can't be reopened, so here's a fresh start.
            </p>
          </div>

          <div class="start__choices">
            <div class="start__field" role="radiogroup" aria-labelledby="track-label">
              <p id="track-label" class="start__label lfs-text-label-small">Genre track</p>
              <div class="start__chips">
                <GameChip
                  v-for="t in tracks"
                  :key="t.slug"
                  v-model="trackSlug"
                  name="track"
                  :value="t.slug"
                >
                  {{ t.name }}
                </GameChip>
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
          <!-- Before it's ready, a press would load the page again and lose the choices. -->
          <GameButton type="submit" :disabled="!ready">Play<GameIcon name="play" /></GameButton>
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

.start__gone {
  margin: var(--lfs-space-3) 0 0;
  color: var(--lfs-color-text-brass-light);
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

/* Covers its card, unseen, so clicks and the keyboard work as usual. */
.start__radio {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  opacity: 0;
  cursor: pointer;
}

.mode:has(:focus-visible) {
  outline: var(--lfs-border-thick) solid transparent;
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

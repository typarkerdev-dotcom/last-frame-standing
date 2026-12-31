<script setup lang="ts">
import {
  decadeWinners,
  finalsStage,
  pickInFinals,
  startGauntlet,
  undoInFinals,
} from '#shared/utils/finals'
import { undoableYear, type Film, type Run } from '#shared/utils/run'
import type { TapGuard } from '#shared/utils/tap-guard'

// Everything after the last year: the decade finals, their winners, the gauntlet
// and its recap. Which one shows comes from the run. Until it's `active`, it
// loads behind the last year's reveal, out of reach.
const props = defineProps<{
  run: Run
  active: boolean
  taps: TapGuard
  /** What the last yearly move did, for screen readers. */
  news: string
}>()
const emit = defineEmits<{ update: [run: Run]; restart: []; seeRun: [] }>()

const stage = computed(() => finalsStage(props.run))
// Loaded while the player looks at the bracket, so it's there when the end screen opens.
watch(
  () => stage.value.name === 'champion',
  (done) => {
    if (done) loadSharedPeople(props.run.keepers).catch(() => {})
  },
  { immediate: true },
)
/** New for every screen, so each one starts fresh and moves in. */
const screenKey = computed(() => {
  const { value } = stage
  if (value.name === 'decade-final') return `decade-${value.number}`
  if (value.name === 'match') return `match-${value.played}`
  return value.name
})

const accept = () => props.taps.accept()
/** What the last move did, for screen readers. */
const said = ref(props.news)
function pick(film: Film) {
  const { value } = stage
  said.value =
    value.name === 'decade-final'
      ? `${film.title} wins the ${value.decade.decade}s.`
      : `${film.title} goes on.`
  emit('update', pickInFinals(props.run, film))
}
const decadesWon = computed(
  () => new Map(decadeWinners(props.run).map(({ decade, film }) => [film.id, decade])),
)

const undone = computed(() => undoInFinals(props.run))
const undoLabel = computed(() => {
  // Before the first decade final, Undo goes back to the last year.
  const last = undone.value?.step === 'pick' && undoableYear(props.run)
  if (last) return `Undo ${last.year} ${last.move}`
  return stage.value.name === 'champion' ? 'Undo final pick' : 'Undo last pick'
})
function undo() {
  if (!undone.value || !accept()) return
  said.value = 'Last pick undone.'
  emit('update', undone.value)
}

/** The film being crowned, while its reveal plays, and the run once it has been. */
const crowning = shallowRef<{ film: Film; from: DOMRect; run: Run }>()
function crown(film: Film, from: DOMRect) {
  crowning.value = { film, from, run: pickInFinals(props.run, film) }
  said.value = `${film.title} is your last frame standing.`
}
/** The reveal hides the final, so the recap can take its place. */
function recordCrown() {
  if (crowning.value && stage.value.name === 'match') emit('update', crowning.value.run)
}
function endCrowning() {
  recordCrown()
  crowning.value = undefined
  // A tap meant for the reveal must not press a button on the recap.
  props.taps.pause()
}
function skipCrowning() {
  if (crowning.value && accept()) endCrowning()
}

const inPlay = computed(() => props.active && !crowning.value)

// Every screen starts at its top. The recap can be long.
watch(screenKey, () => window.scrollTo(0, 0))
</script>

<template>
  <main class="finals" :inert="!inPlay">
    <Transition name="finals" mode="out-in">
      <div :key="screenKey" class="finals__screen">
        <GameDecadeFinal
          v-if="stage.name === 'decade-final'"
          :decade="stage.decade"
          :active="inPlay"
          :news="said"
          :accept="accept"
          @pick="pick"
        />
        <GameDecadeWinners
          v-else-if="stage.name === 'decade-winners'"
          :run="run"
          :active="inPlay"
          :news="said"
        />
        <GameHeadToHead
          v-else-if="stage.name === 'match'"
          :stage="stage"
          :decades-won="decadesWon"
          :crowned="crowning?.film"
          :active="inPlay"
          :news="said"
          :accept="accept"
          @pick="pick"
          @crown="crown"
        />
        <GameBracketRecap
          v-else-if="stage.name === 'champion'"
          :run="run"
          :champion="stage.champion"
          :active="inPlay"
          :news="said"
        />
        <GameNothingKept v-else :active="inPlay" :news="said" />
      </div>
    </Transition>

    <div
      v-if="undone || !['decade-final', 'match'].includes(stage.name)"
      class="finals__actions game-actions"
      :class="{
        'finals__actions--bar': stage.name === 'champion',
        'finals__actions--quiet': ['decade-final', 'match'].includes(stage.name),
      }"
    >
      <GameButton v-if="undone" variant="secondary" @click="undo">{{ undoLabel }}</GameButton>
      <GameButton
        v-if="stage.name === 'decade-winners'"
        @click="accept() && emit('update', startGauntlet(run))"
      >
        {{ run.keepers.length === 1 ? 'Crown your film' : 'Start the gauntlet' }}
      </GameButton>
      <GameButton v-if="stage.name === 'champion'" @click="accept() && emit('seeRun')">
        See your run
      </GameButton>
      <GameButton v-if="stage.name === 'nothing-kept'" @click="accept() && emit('restart')">
        Start a new run
      </GameButton>
    </div>
  </main>

  <!-- The reveal is only a picture to a screen reader, so its words are here. -->
  <p class="sr-only" aria-live="polite">{{ crowning ? said : '' }}</p>
  <Transition name="reveal">
    <GameReveal
      v-if="crowning"
      :film="crowning.film"
      :from="crowning.from"
      champion
      @covered="recordCrown"
      @done="endCrowning"
      @skip="skipCrowning"
    />
  </Transition>
</template>

<style>
.finals {
  display: flex;
  flex: 1;
  flex-direction: column;
}

.finals__screen {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  padding: var(--lfs-space-3) var(--lfs-space-5);
}

.finals-leave-active {
  transition: opacity 100ms ease-in;
}

.finals-enter-active {
  transition: opacity 220ms ease-out;
}

.finals-enter-from,
.finals-leave-to {
  opacity: 0;
}

@keyframes finals-rise {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
}

@media (min-width: 900px) {
  .finals__screen {
    padding-block: var(--lfs-space-6);
  }
}

/* As on the pick screen, the buttons sit right under the posters when there's room. */
@media (min-width: 900px) and (min-height: 640px) {
  .finals:not(:has(.recap)) {
    justify-content: center;
  }

  .finals:not(:has(.recap)) .finals__screen {
    flex: none;
  }

  .finals__actions:not(.finals__actions--bar) {
    position: static;
    border-top: 0;
  }

  .finals__actions:not(.finals__actions--bar) .game-button {
    width: 280px;
    height: 56px;
  }
}

@media (max-width: 899px) and (max-height: 809px), (min-width: 900px) and (max-height: 739px) {
  .finals__screen {
    padding-block: var(--lfs-space-2);
  }
}

/* While there's a film to pick, Undo stays smaller than the posters. */
.finals .finals__actions--quiet .game-button {
  flex: none;
  width: 200px;
  height: 44px;
  border-color: var(--lfs-color-border-strong);
  color: var(--lfs-color-text-secondary);
}
</style>

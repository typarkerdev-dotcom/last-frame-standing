<script setup lang="ts">
import {
  decadeWinners,
  finalsStage,
  pickInFinals,
  startGauntlet,
  undoInFinals,
} from '#shared/utils/finals'
import type { Film, Run } from '#shared/utils/run'
import type { TapGuard } from '#shared/utils/tap-guard'

// Everything after the last year: the decade finals, their winners, the gauntlet
// and its recap. Which one shows comes from the run. Until it's `active`, it
// loads behind the last year's reveal, out of reach.
const props = defineProps<{ run: Run; active: boolean; taps: TapGuard }>()
const emit = defineEmits<{ update: [run: Run]; restart: []; seeRun: [] }>()

const stage = computed(() => finalsStage(props.run))
/** New for every screen, so each one starts fresh and moves in. */
const screenKey = computed(() => {
  const { value } = stage
  if (value.name === 'decade-final') return `decade-${value.number}`
  if (value.name === 'match') return `match-${value.played}`
  return value.name
})

const accept = () => props.taps.accept()
const pick = (film: Film) => emit('update', pickInFinals(props.run, film))
const decadesWon = computed(
  () => new Map(decadeWinners(props.run).map(({ decade, film }) => [film.id, decade])),
)

const undone = computed(() => undoInFinals(props.run))
const undoLabel = computed(() => {
  // Before the first decade final, Undo goes back to the last year.
  if (undone.value?.step === 'pick') return `Undo ${props.run.keepers.at(-1)!.year} pick`
  return stage.value.name === 'champion' ? 'Undo final pick' : 'Undo last pick'
})
function undo() {
  if (undone.value && accept()) emit('update', undone.value)
}

/** The film being crowned, while its reveal plays, and the run once it has been. */
const crowning = shallowRef<{ film: Film; from: DOMRect; run: Run }>()
function crown(film: Film, from: DOMRect) {
  crowning.value = { film, from, run: pickInFinals(props.run, film) }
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
          :accept="accept"
          @pick="pick"
        />
        <GameDecadeWinners
          v-else-if="stage.name === 'decade-winners'"
          :run="run"
          :active="inPlay"
        />
        <GameHeadToHead
          v-else-if="stage.name === 'match'"
          :stage="stage"
          :decades-won="decadesWon"
          :crowned="crowning?.film"
          :active="inPlay"
          :accept="accept"
          @pick="pick"
          @crown="crown"
        />
        <GameBracketRecap
          v-else-if="stage.name === 'champion'"
          :run="run"
          :champion="stage.champion"
          :active="inPlay"
        />
        <div v-else class="game-message">
          <h1>That's every year</h1>
          <p>You didn't keep any films, so there's nothing to face off.</p>
        </div>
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

/* A film to tap: the lamp comes on under the mouse, the one picked lights up, and
   the rest go dark. */
.film-button {
  display: flex;
  align-items: flex-start;
  min-width: 0;
  padding: 0;
  border: 0;
  border-radius: var(--lfs-radius-md);
  background: none;
  font: inherit;
  cursor: pointer;
  transition:
    opacity 200ms ease-out,
    transform 240ms cubic-bezier(0.2, 0, 0.2, 1);
}

.film-button:focus-visible {
  box-shadow: none;
}

.film-button:focus-visible .poster-card__case {
  box-shadow: var(--lfs-shadow-glow-focus);
}

@media (hover: hover) {
  .film-button:hover {
    transform: translateY(-6px) scale(1.04);
  }

  /* The rest step back. */
  :has(> .film-button:hover) > .film-button:not(:hover) {
    opacity: 0.6;
  }

  .film-button:hover .poster-card__case {
    background: var(--lfs-color-decor-brass-light);
    animation: none;
  }

  .film-button:hover .poster-card__action {
    background: var(--lfs-color-decor-brass-light);
  }

  .film-button:hover .poster-card__lamp,
  .film-button:hover:not(:focus-visible) .poster-card__case {
    box-shadow: var(--lfs-shadow-glow-spotlight);
  }
}

.film-button:active .poster-card__case,
.film-button.film-button--won .poster-card__case {
  background: var(--lfs-color-decor-brass-light);
  box-shadow: var(--lfs-shadow-glow-spotlight);
}

.film-button.film-button--won {
  opacity: 1;
  transform: scale(1.06);
}

.film-button.film-button--won .poster-card__action {
  background: var(--lfs-color-decor-brass-light);
}

:is(.decade, .match) .film-button.film-button--lost {
  opacity: 0.25;
  transform: scale(0.95);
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

@media (prefers-reduced-motion: reduce) {
  .film-button:hover,
  .film-button.film-button--won,
  :is(.decade, .match) .film-button.film-button--lost {
    transform: none;
  }
}
</style>

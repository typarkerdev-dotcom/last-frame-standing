<script setup lang="ts">
import { createTapGuard } from '#shared/utils/tap-guard'

// A short animated look at how a run works, in three steps. A pretend player taps
// through a small stage, then it holds still until the real player moves on, so
// nobody has to read at the animation's pace. The words say it all without it.
defineProps<{
  /** Opened from the top bar, over the game, so its buttons lead back there. */
  overGame?: boolean
}>()
const emit = defineEmits<{
  /** The player reached the end, or skipped the rest. */
  done: []
}>()

/**
 * `beats` are when each part of a step's animation starts, in milliseconds. Each
 * step ends within 5 seconds, past which WCAG 2.2.2 asks for a pause button.
 */
const STEPS = [
  { heading: 'Keep one film a year', beats: [900, 1500, 2400, 2900, 3800, 4400] },
  { heading: 'Pick each decade’s winner', beats: [900, 1700] },
  { heading: 'Crown one winner', beats: [900, 1600, 2500, 3200] },
]

const step = ref(0)
const last = computed(() => step.value === STEPS.length - 1)
/** How many of the step's beats have started. */
const beat = ref(0)

let timers: ReturnType<typeof setTimeout>[] = []
const stop = () => timers.forEach(clearTimeout)
function animate() {
  stop()
  const { beats } = STEPS[step.value]!
  // With reduced motion, the step opens on its last picture.
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  beat.value = still ? beats.length : 0
  timers = still ? [] : beats.map((ms, i) => setTimeout(() => (beat.value = i + 1), ms))
}
onMounted(animate)
onUnmounted(stop)

const screen = useTemplateRef<HTMLElement>('screen')
// A player who had scrolled the start sheet still sees the step from its top.
const toTop = () => (screen.value?.closest('dialog') ?? window).scrollTo(0, 0)
onMounted(toTop)

const focusHeading = useScreenFocus(screen)
async function show(next: number) {
  step.value = next
  animate()
  await nextTick()
  toTop()
  focusHeading()
}

// Each button puts another one under the player's finger.
const taps = createTapGuard()
function next() {
  if (!taps.accept()) return
  if (last.value) emit('done')
  else show(step.value + 1)
}
function skip() {
  if (taps.accept()) emit('done')
}
function again() {
  if (taps.accept()) show(0)
}

// Step 1: keep a film, skip a year, keep another. Films are numbers, drawn by TutorialArt.
const YEARS = [
  { year: 1994, films: [1, 2, 3], kept: 1 },
  { year: 1995, films: [4, 5, 6], kept: null },
  { year: 1996, films: [8, 7, 9], kept: 7 },
]
const turn = computed(() => (beat.value < 2 ? 0 : beat.value < 4 ? 1 : 2))
const showing = computed(() => YEARS[turn.value]!)
const tapped = computed(() => [1, 3, 5, 6].includes(beat.value))
/** How many years are over, and so on the shelf. */
const shelved = computed(() => (beat.value >= 6 ? 3 : turn.value))

// Step 2: one tap decides the 1990s, then every decade's winner lines up.
const NINETIES = [1, 10, 7, 13]
const WINNERS = [
  { decade: 1980, film: 19 },
  { decade: 1990, film: 7 },
  { decade: 2000, film: 18 },
]

// Step 3: the film kept in 1996 beats two others and takes the crown.
const CHAMPION = 7
const rival = computed(() => (beat.value < 2 ? 19 : 18))
const matchWon = computed(() => beat.value === 1 || beat.value === 3)
</script>

<template>
  <GameShell no-help status="How to play" :progress="(step + 1) / STEPS.length">
    <main ref="screen" class="tutorial">
      <header class="tutorial__header">
        <p id="tutorial-step" class="tutorial__step lfs-text-label-eyebrow">
          Step {{ step + 1 }} of {{ STEPS.length }}
        </p>
        <h1 class="tutorial__heading" tabindex="-1" aria-describedby="tutorial-step tutorial-line">
          {{ STEPS[step]!.heading }}
        </h1>
        <p id="tutorial-line" class="tutorial__line">
          <template v-if="step === 0">
            <GameTapOrClick /> a poster to keep it. Can’t choose? Skip the year.
          </template>
          <template v-else-if="step === 1">
            After the last year, choose your favorite from each decade.
          </template>
          <template v-else>
            Every film you kept faces off, two at a time, until one is left.
          </template>
        </p>
      </header>

      <div class="tutorial__stage" aria-hidden="true">
        <div v-if="step === 0" class="tutorial__scene">
          <GameYearSign class="tutorial__sign" tag="p" :text="showing.year" />
          <div :key="showing.year" class="tutorial__films">
            <span
              v-for="film in showing.films"
              :key="film"
              class="tutorial__film"
              :class="{
                'tutorial__film--lit': tapped && film === showing.kept,
                'tutorial__film--dim': tapped && film !== showing.kept,
              }"
            >
              <GamePosterCard action="Pick" :won="tapped && film === showing.kept">
                <GameTutorialArt :film="film" />
              </GamePosterCard>
              <span v-if="film === showing.kept && !tapped" class="tutorial__pointer" />
            </span>
          </div>
          <span
            class="tutorial__skip lfs-text-label-small"
            :class="{ 'tutorial__skip--pressed': tapped && showing.kept === null }"
          >
            Skip this year
            <span v-if="showing.kept === null && !tapped" class="tutorial__pointer" />
          </span>
          <div class="tutorial__shelf">
            <span v-for="({ year, kept }, i) in YEARS" :key="year" class="tutorial__slot">
              <span class="tutorial__case">
                <span v-if="i < shelved" class="tutorial__kept lfs-text-caption">
                  <GameTutorialArt v-if="kept !== null" :film="kept" />
                  <template v-else>Skip</template>
                </span>
              </span>
              <span class="tutorial__year lfs-text-caption">{{ year }}</span>
            </span>
          </div>
        </div>

        <div v-else-if="step === 1 && beat < 2" class="tutorial__scene">
          <GameYearSign class="tutorial__sign" tag="p" text="1990s" />
          <div class="tutorial__films tutorial__films--four">
            <span
              v-for="film in NINETIES"
              :key="film"
              class="tutorial__film"
              :class="{
                'tutorial__film--lit': beat === 1 && film === CHAMPION,
                'tutorial__film--dim': beat === 1 && film !== CHAMPION,
              }"
            >
              <GamePosterCard action="Pick" :won="beat === 1 && film === CHAMPION">
                <GameTutorialArt :film="film" />
              </GamePosterCard>
              <span v-if="beat === 0 && film === CHAMPION" class="tutorial__pointer" />
            </span>
          </div>
        </div>
        <div v-else-if="step === 1" class="tutorial__scene">
          <div class="tutorial__films tutorial__films--winners">
            <span v-for="{ decade, film } in WINNERS" :key="decade" class="tutorial__film">
              <span class="tutorial__decade lfs-text-label-marquee">{{ decade }}s</span>
              <GamePosterCard badge="Winner"><GameTutorialArt :film="film" /></GamePosterCard>
            </span>
          </div>
        </div>

        <div v-else-if="beat < 4" class="tutorial__scene">
          <div class="tutorial__films tutorial__films--match">
            <span class="tutorial__film" :class="{ 'tutorial__film--lit': matchWon }">
              <GamePosterCard large action="Pick" :won="matchWon">
                <GameTutorialArt :film="CHAMPION" />
              </GamePosterCard>
              <span v-if="!matchWon" class="tutorial__pointer" />
            </span>
            <span class="tutorial__vs lfs-text-label-marquee">VS</span>
            <span
              :key="rival"
              class="tutorial__film tutorial__film--rival"
              :class="{ 'tutorial__film--dim': matchWon }"
            >
              <GamePosterCard large action="Pick">
                <GameTutorialArt :film="rival" />
              </GamePosterCard>
            </span>
          </div>
        </div>
        <div v-else class="tutorial__scene tutorial__scene--crown">
          <span class="tutorial__champion">
            <GamePosterCard badge="Winner"><GameTutorialArt :film="CHAMPION" /></GamePosterCard>
          </span>
          <p class="tutorial__crown lfs-text-heading-h2">Last frame standing</p>
        </div>
      </div>

      <div class="tutorial__actions game-actions">
        <GameButton v-if="last" variant="secondary" @click="again">Watch again</GameButton>
        <GameButton v-else variant="secondary" @click="skip">
          {{ overGame ? 'Close' : 'Skip tutorial' }}
        </GameButton>
        <GameButton @click="next">
          <template v-if="!last">Next</template>
          <template v-else-if="overGame">Done</template>
          <template v-else>Start your run<GameIcon name="play" /></template>
        </GameButton>
      </div>
    </main>
  </GameShell>
</template>

<style>
.tutorial {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  gap: var(--lfs-space-4);
  padding-top: var(--lfs-space-3);
}

.tutorial__header {
  display: flex;
  flex: none;
  flex-direction: column;
  align-items: center;
  gap: var(--lfs-space-1);
  padding: 0 var(--lfs-space-5);
  text-align: center;
}

.tutorial__step,
.tutorial__heading,
.tutorial__line,
.tutorial__crown {
  margin: 0;
}

.tutorial__step {
  color: var(--lfs-color-text-brass);
}

.tutorial__heading {
  color: var(--lfs-color-text-on-velvet);
  font-size: min(var(--lfs-text-heading-h2-font-size), 8.4vw);
}

/* Two lines on a phone in every step, so the stage doesn't move between them. */
.tutorial__line {
  max-width: 20rem;
  min-height: 2lh;
  color: var(--lfs-color-text-brass-light);
  text-wrap: balance;
}

/* A small screen inside the screen, 320 by 340 units. The unit grows to fit the room there is. */
.tutorial__stage {
  --u: max(0.7px, min((100vw - 40px) / 320, (100svh - 350px) / 340, 1.5px));

  position: relative;
  display: flex;
  flex: none;
  width: calc(320 * var(--u));
  height: calc(340 * var(--u));
  margin-block: auto;
  overflow: hidden;
  border: var(--lfs-border-thin) solid var(--lfs-color-border-brass);
  border-radius: var(--lfs-radius-lg);
  background: radial-gradient(
      circle at 50% 0,
      var(--lfs-color-bg-raised),
      transparent calc(260 * var(--u))
    )
    var(--lfs-color-bg-sunken);
}

.tutorial__scene {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: calc(12 * var(--u));
  animation: tutorial-fade 240ms ease-out backwards;
}

.tutorial .tutorial__sign {
  --sign-scale: calc(var(--u) / 1px * 0.36);
}

/* The labels on the posters shrink and grow with the stage too. */
.tutorial .poster-card__action {
  bottom: calc(-11 * var(--u));
  min-width: calc(44 * var(--u));
  height: calc(22 * var(--u));
  padding: 0 calc(10 * var(--u));
  font-size: calc(12 * var(--u));
}

.tutorial .poster-card--large .poster-card__action {
  bottom: calc(-15 * var(--u));
  min-width: calc(76 * var(--u));
  height: calc(30 * var(--u));
  font-size: calc(14 * var(--u));
}

.tutorial .poster-card__badge {
  top: calc(6 * var(--u));
  left: calc(6 * var(--u));
  padding: calc(3 * var(--u)) calc(6 * var(--u));
  font-size: calc(11 * var(--u));
  line-height: 1.2;
}

.tutorial .poster-card__badge .game-icon,
.tutorial .poster-card__action .game-icon {
  width: calc(12 * var(--u));
  height: calc(12 * var(--u));
}

.tutorial__films {
  --card: calc(76 * var(--u));

  display: flex;
  align-items: flex-start;
  justify-content: center;
  gap: calc(14 * var(--u));
}

.tutorial__films--four {
  --card: calc(64 * var(--u));

  gap: calc(10 * var(--u));
}

.tutorial__films--winners {
  --card: calc(86 * var(--u));
}

.tutorial__films--match {
  --card: calc(118 * var(--u));

  gap: calc(10 * var(--u));
}

.tutorial__film {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--lfs-space-2);
  width: var(--card);
  animation: tutorial-deal 320ms cubic-bezier(0.2, 0, 0.2, 1) backwards;
  transition:
    opacity 200ms ease-out,
    transform 240ms cubic-bezier(0.2, 0, 0.2, 1);
}

.tutorial__film:nth-child(2) {
  animation-delay: 60ms;
}

.tutorial__film:nth-child(3) {
  animation-delay: 120ms;
}

.tutorial__film:nth-child(4) {
  animation-delay: 180ms;
}

.tutorial__film--rival {
  animation-name: tutorial-rival;
}

.tutorial__film--lit {
  transform: scale(1.06);
}

.tutorial__film--lit .poster-card__case {
  background: var(--lfs-color-decor-brass-light);
  box-shadow: var(--lfs-shadow-glow-spotlight);
}

.tutorial__film--dim {
  opacity: 0.35;
}

.tutorial__film--dim .poster-card__action {
  visibility: hidden;
}

/* The pretend player's finger: it slides in, then presses. */
.tutorial__pointer {
  position: absolute;
  top: 55%;
  left: 50%;
  z-index: 1;
  width: calc(26 * var(--u));
  height: calc(26 * var(--u));
  margin: calc(-13 * var(--u)) 0 0 calc(-13 * var(--u));
  border: var(--lfs-border-heavy) solid var(--lfs-color-bg-canvas);
  border-radius: var(--lfs-radius-full);
  background: var(--lfs-color-text-on-velvet);
  box-shadow: var(--lfs-shadow-elevation-2);
  animation: tutorial-point 900ms cubic-bezier(0.3, 0, 0.2, 1) both;
}

.tutorial__skip {
  position: relative;
  margin-top: calc(6 * var(--u));
  padding: calc(3 * var(--u)) calc(14 * var(--u));
  border: var(--lfs-border-thin) solid var(--lfs-color-border-brass);
  border-radius: var(--lfs-radius-sm);
  color: var(--lfs-color-text-primary);
  font-size: calc(13 * var(--u));
  transition:
    background 150ms ease-out,
    color 150ms ease-out;
}

.tutorial__skip--pressed {
  background: var(--lfs-color-bg-brass);
  color: var(--lfs-color-text-on-brass);
}

.tutorial__shelf {
  display: flex;
  gap: calc(14 * var(--u));
}

.tutorial__slot {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.tutorial__case {
  width: calc(40 * var(--u));
  height: calc(60 * var(--u));
  border: var(--lfs-border-thin) dashed var(--lfs-color-border-strong);
  border-radius: var(--lfs-radius-sm);
}

.tutorial__kept {
  position: relative;
  display: grid;
  place-items: center;
  width: 100%;
  height: 100%;
  color: var(--lfs-color-text-secondary);
  animation: tutorial-shelve 360ms cubic-bezier(0.3, 1.4, 0.6, 1) backwards;
}

.tutorial__kept .poster-card__art {
  inset: 0;
  width: 100%;
  height: 100%;
}

.tutorial__kept,
.tutorial__year {
  font-size: calc(12 * var(--u));
}

.tutorial__year {
  color: var(--lfs-color-text-secondary);
}

.tutorial__decade,
.tutorial__vs {
  color: var(--lfs-color-text-brass);
  text-transform: none;
}

.tutorial__vs {
  margin-top: calc(var(--card) * 0.75);
}

.tutorial__scene--crown {
  background: radial-gradient(
    circle at 50% 42%,
    var(--lfs-color-bg-velvet),
    transparent calc(190 * var(--u))
  );
}

.tutorial__champion {
  width: calc(140 * var(--u));
  animation: tutorial-crown 520ms cubic-bezier(0.3, 1.4, 0.6, 1) backwards;
}

.tutorial__crown {
  color: var(--lfs-color-text-brass-light);
  font-size: calc(28 * var(--u));
  animation: tutorial-deal 400ms cubic-bezier(0.2, 0, 0.2, 1) 200ms backwards;
}

.tutorial__actions {
  align-self: stretch;
}

@media (min-width: 900px) {
  .tutorial {
    padding-top: var(--lfs-space-6);
  }

  .tutorial__heading {
    font-size: var(--lfs-text-heading-h1-font-size);
  }

  .tutorial__line {
    max-width: none;
    min-height: 0;
    font-size: var(--lfs-text-body-l-font-size);
  }

  .tutorial__actions {
    border-top: 0;
  }
}

@keyframes tutorial-fade {
  from {
    opacity: 0;
  }
}

@keyframes tutorial-deal {
  from {
    opacity: 0;
    transform: translateY(16px);
  }
}

@keyframes tutorial-rival {
  from {
    opacity: 0;
    transform: translateX(40px);
  }
}

@keyframes tutorial-point {
  0%,
  25% {
    opacity: 0;
    transform: translate(150%, 220%);
  }

  75% {
    opacity: 1;
    transform: none;
  }

  90% {
    transform: scale(0.7);
  }

  100% {
    opacity: 1;
    transform: none;
  }
}

@keyframes tutorial-shelve {
  from {
    opacity: 0;
    transform: translateY(-40px) scale(1.4);
  }
}

@keyframes tutorial-crown {
  from {
    opacity: 0;
    transform: scale(0.7);
  }
}

@media (prefers-reduced-motion: reduce) {
  .tutorial *,
  .tutorial__film--lit {
    animation: none;
    transition: none;
  }

  .tutorial__film--lit {
    transform: none;
  }
}
</style>

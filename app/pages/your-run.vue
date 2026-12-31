<script setup lang="ts">
import { finalsStage, yearsByDecade } from '#shared/utils/finals'
import type { Film } from '#shared/utils/run'
import type { SharedPerson } from '#shared/utils/shared-people'
import { createTapGuard } from '#shared/utils/tap-guard'

// The end of a run: the film that won, then every year and what was kept from it.
// It has its own address, so the browser's Back button returns to the bracket.
definePageMeta({
  middleware: () => {
    const run = useRun().value
    if (!run) return navigateTo('/')
    if (run.step !== 'finished' || finalsStage(run).name !== 'champion') return navigateTo('/play')
  },
})

useHead({ title: 'Your run · Last Frame Standing' })

// Taken once, so nothing changes under the player as the page goes away.
const run = useRun().value!
const stage = finalsStage(run)
const champion = stage.name === 'champion' ? stage.champion : undefined
const decades = yearsByDecade(run)

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
const kept = run.keepers.length
const skipped = run.years.length - kept
const summary = [
  count(run.years.length, 'year', 'years'),
  `${count(kept, 'film', 'films')} kept`,
  `${skipped || 'none'} skipped`,
].join(' · ')

const [first, last] = [run.years[0], run.years.at(-1)]
const span =
  first === last ? `Your run was just ${first}` : `Every year of your run, ${first} to ${last}`

// Play again sits where See your run was, so a double tap must not press both.
const taps = createTapGuard()
function playAgain() {
  if (!taps.accept()) return
  countPlay({ signal: 'play-again' })
  navigateTo('/')
}

/** The film whose card is open, and the button that opened it. */
const opened = shallowRef<{ film: Film; button: HTMLElement }>()
function open(film: Film, button: HTMLElement) {
  if (taps.accept()) opened.value = { film, button }
}
function closed() {
  const button = opened.value?.button
  opened.value = undefined
  // Safari doesn't focus a button that's clicked, so the browser can't always go back to it.
  button?.focus({ preventScroll: true })
  // The second tap of a double tap on Close must not press what was under the card.
  taps.pause()
}

/** An extra, so if it doesn't load, the screen does without it. */
const people = shallowRef<SharedPerson[]>([])
onMounted(async () => {
  const found = await loadSharedPeople(run.keepers).catch(() => [])
  if (found.length === 0) return
  people.value = found
  // The list below just moved down, so a tap already on its way must not open another film.
  taps.pause()
})

useScreenFocus(useTemplateRef<HTMLElement>('top'))
</script>

<template>
  <GameShell portfolio status="Run complete" :progress="1">
    <main class="wrap">
      <div class="wrap__body">
        <div class="wrap__lead">
          <header ref="top" class="wrap__top">
            <p class="wrap__eyebrow lfs-text-label-eyebrow">Final curtain</p>
            <h1 class="wrap__heading" tabindex="-1" aria-describedby="wrap-summary">
              That's a wrap
            </h1>
            <p id="wrap-summary" class="wrap__summary lfs-text-body-s">{{ summary }}</p>
          </header>
          <!-- The AI taste profile goes here later. What follows moves down to make room. -->
          <section v-if="champion" class="wrap__winner">
            <h2 class="wrap__label lfs-text-label-marquee">Last frame standing</h2>
            <div class="wrap__stage">
              <button
                type="button"
                class="wrap__champion film-button"
                aria-haspopup="dialog"
                @click="open(champion, $event.currentTarget as HTMLElement)"
              >
                <GamePosterCard :film="champion" badge="Crowned" credit large />
                <span class="wrap__more lfs-text-label-small">
                  See who made it<GameIcon name="chevron-right" />
                </span>
              </button>
            </div>
            <p v-if="kept === 1" class="wrap__won lfs-text-body-s">Your only keeper</p>
          </section>
        </div>

        <div class="wrap__lists">
          <GameSharedPeople
            v-if="people.length > 0"
            :people="people"
            :films="run.keepers"
            @open="open"
          />
          <section class="wrap__keepers">
            <header>
              <h2 class="wrap__subheading lfs-text-heading-h3">Your keepers</h2>
              <p class="wrap__summary lfs-text-body-s">
                {{ span }}.
                <span class="wrap__hint"><GameTapOrClick /> a film to see who made it.</span>
              </p>
            </header>
            <div class="wrap__decades">
              <section v-for="{ decade, years } in decades" :key="decade">
                <h3 class="wrap__label wrap__label--decade lfs-text-label-marquee">
                  {{ decade }}s
                </h3>
                <ol class="wrap__years" role="list">
                  <GameKeeperRow
                    v-for="{ year, film } in years"
                    :key="year"
                    :year="year"
                    :film="film"
                    @open="film && open(film, $event)"
                  />
                </ol>
              </section>
            </div>
          </section>
        </div>
      </div>

      <div class="game-actions">
        <GameButton @click="playAgain">Play again</GameButton>
      </div>
    </main>
    <GameFilmCard v-if="opened" :film="opened.film" @closed="closed" />
  </GameShell>
</template>

<style>
.wrap {
  display: flex;
  flex: 1;
  flex-direction: column;
}

.wrap__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--lfs-space-6);
  padding: var(--lfs-space-5);
}

.wrap__lead {
  display: flex;
  flex-direction: column;
  gap: var(--lfs-space-6);
}

.wrap__top {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--lfs-space-2);
  text-align: center;
}

.wrap__eyebrow,
.wrap__heading,
.wrap__summary,
.wrap__label,
.wrap__won,
.wrap__subheading {
  margin: 0;
}

.wrap__eyebrow,
.wrap__label {
  color: var(--lfs-color-text-brass);
}

.wrap__summary {
  color: var(--lfs-color-text-secondary);
}

.wrap__winner {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--lfs-space-2);
}

.wrap__stage {
  position: relative;
  width: 160px;
  padding-top: var(--lfs-space-2);
}

/* The spotlight: a cone from just above the lamp, fading out toward the floor. */
.wrap__stage::before {
  content: '';
  position: absolute;
  top: 0;
  left: 50%;
  width: 300px;
  height: 310px;
  background: linear-gradient(var(--lfs-color-decor-brass-light), transparent);
  clip-path: polygon(40.7% 0, 59.3% 0, 100% 100%, 0 100%);
  opacity: 0.36;
  translate: -50% 0;
  animation: wrap-light 900ms ease-out 250ms backwards;
}

.wrap__champion {
  position: relative;
  flex-direction: column;
  align-items: center;
  gap: var(--lfs-space-3);
  width: 100%;
  color: inherit;
}

.wrap__champion .poster-card__words {
  text-align: center;
}

.wrap__won {
  color: var(--lfs-color-text-secondary);
}

.wrap__more {
  display: flex;
  align-items: center;
  gap: var(--lfs-space-1);
  height: 36px;
  padding: 0 var(--lfs-space-3) 0 var(--lfs-space-4);
  border: var(--lfs-border-thick) solid var(--lfs-color-border-brass);
  border-radius: var(--lfs-radius-full);
  white-space: nowrap;
}

.wrap__more .game-icon {
  width: 16px;
  height: 16px;
  color: var(--lfs-color-text-brass);
}

.wrap__hint {
  color: var(--lfs-color-text-primary);
}

.wrap__lists {
  display: flex;
  flex-direction: column;
  gap: var(--lfs-space-8);
}

.wrap__keepers {
  display: flex;
  flex-direction: column;
  gap: var(--lfs-space-4);
}

.wrap__subheading {
  margin-bottom: var(--lfs-space-1);
}

.wrap__decades {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 190px), 1fr));
  gap: var(--lfs-space-4) var(--lfs-space-8);
}

/* The s in 1980s stays small, as on the signs. */
.wrap__label--decade {
  margin-bottom: var(--lfs-space-1);
  text-transform: none;
}

.wrap__years {
  margin: 0;
  padding: 0;
  list-style: none;
}

/* The winner comes up first, then the list. */
.wrap__lead {
  animation: wrap-rise 420ms cubic-bezier(0.2, 0, 0.2, 1) backwards;
}

.wrap__lists {
  animation: wrap-rise 420ms cubic-bezier(0.2, 0, 0.2, 1) 160ms backwards;
}

@keyframes wrap-rise {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
}

@keyframes wrap-light {
  from {
    opacity: 0;
  }
}

@media (min-width: 900px) {
  .wrap__body {
    flex-direction: row;
    align-items: flex-start;
    gap: min(var(--lfs-space-16), 4.4vw);
    padding: var(--lfs-space-12) min(8.33vw, 120px);
  }

  .wrap__lead {
    flex: none;
    gap: var(--lfs-space-8);
    width: clamp(260px, 27.8vw, 400px);
  }

  .wrap__top {
    align-items: flex-start;
    text-align: left;
  }

  .wrap__lists {
    flex: 1;
    gap: var(--lfs-space-12);
    min-width: 0;
  }

  .wrap__keepers {
    gap: var(--lfs-space-6);
  }

  .wrap__decades {
    row-gap: var(--lfs-space-8);
  }
}

/* The winner stays in view beside a list taller than the screen. */
@media (min-width: 900px) and (min-height: 640px) {
  .wrap__lead {
    position: sticky;
    top: var(--lfs-space-5);
  }
}

/* Short laptop windows, so all of the winner shows above the button. */
@media (min-width: 900px) and (max-height: 739px) {
  .wrap__body {
    padding-top: var(--lfs-space-6);
  }

  .wrap__lead {
    gap: var(--lfs-space-4);
  }
}

/* The smallest phones, so the winner's title shows without scrolling. */
@media (max-width: 899px) and (max-height: 645px) {
  .wrap__body,
  .wrap__lead {
    gap: var(--lfs-space-4);
  }

  .wrap__body {
    padding-top: var(--lfs-space-2);
  }

  .wrap__stage {
    width: 120px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .wrap__lead,
  .wrap__lists,
  .wrap__stage::before {
    animation: none;
  }
}
</style>

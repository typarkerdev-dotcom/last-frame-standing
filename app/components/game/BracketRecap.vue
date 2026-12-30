<script setup lang="ts">
import { bracketOf } from '#shared/utils/finals'
import type { Film, Run } from '#shared/utils/run'

// How the gauntlet played out, champion first. The rounds run backwards from the
// final in the page, which suits a phone and a screen reader, and a wide screen
// lays them out from left to right as a bracket.
const props = defineProps<{ run: Run; champion: Film; active: boolean; news: string }>()

const rounds = computed(() => bracketOf(props.run))
const byes = computed(() => rounds.value[0]?.matches.filter((match) => match.bye).length ?? 0)

const summary = computed(() => {
  const keepers = props.run.keepers.length
  if (keepers === 1) return 'One keeper, so no matches to play.'
  const matches = keepers - 1
  const parts = [`${keepers} keepers, ${matches} ${matches === 1 ? 'match' : 'matches'}.`]
  if (byes.value > 0) {
    parts.push(`${byes.value} ${byes.value === 1 ? 'film' : 'films'} had a bye in round 1.`)
  }
  return parts.join(' ')
})

const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven']
const path = computed(() => {
  if (rounds.value.length === 0) return ''
  const { id } = props.champion
  const hadBye = rounds.value[0]!.matches.some((m) => m.bye && m.winner!.id === id)
  const wins = rounds.value.length - Number(hadBye)
  const won = `${NUMBERS[wins] ?? wins} ${wins === 1 ? 'win' : 'wins'}`
  return hadBye ? `A bye in round 1, then ${won}.` : `${won[0]!.toUpperCase()}${won.slice(1)}.`
})

/** The rounds before the quarterfinals, which a phone hides until asked. */
const earlyCount = computed(() => Math.max(0, rounds.value.length - 3))
const showEarly = ref(false)
const recap = useTemplateRef<HTMLElement>('recap')
/** The button goes away, so the keyboard's place moves to the first round it showed. */
async function showRounds() {
  showEarly.value = true
  await nextTick()
  recap.value?.querySelector<HTMLElement>('.recap__round--early h2')?.focus()
}
const earlyLabel = computed(() => {
  if (earlyCount.value === 1) return 'Show round 1'
  return `Show rounds 1 ${earlyCount.value === 2 ? 'and' : 'to'} ${earlyCount.value}`
})
</script>

<template>
  <section ref="recap" class="recap">
    <GameFinalsHeader
      eyebrow="How the gauntlet played out"
      heading="THE GAUNTLET"
      :prompt="summary"
      :active="active"
      :news="news"
    />

    <!-- An only keeper has no final to stand in. -->
    <div v-if="rounds.length === 0" class="recap__champion">
      <p class="recap__label lfs-text-label-marquee">Last frame standing</p>
      <GamePosterCard :film="champion" badge="Champion" credit />
    </div>
    <div v-else class="recap__rounds">
      <section
        v-for="(round, i) in [...rounds].reverse()"
        :key="round.name"
        class="recap__round"
        :class="{
          'recap__round--final': i === 0,
          'recap__round--early': i > 2,
          'recap__round--shown': showEarly,
        }"
      >
        <h2 tabindex="-1" class="recap__label lfs-text-label-marquee">{{ round.name }}</h2>
        <div v-if="i === 0" class="recap__champion">
          <p class="recap__label lfs-text-label-marquee">Last frame standing</p>
          <GamePosterCard :film="champion" badge="Champion" credit />
          <p v-if="path" class="recap__path lfs-text-body-s">{{ path }}</p>
        </div>
        <!-- Safari drops a list from the screen reader once its bullets are off, unless it says so. -->
        <ol class="recap__matches" role="list">
          <li v-for="(match, m) in round.matches" :key="m" class="recap__slot">
            <div class="recap__match lfs-text-body-s">
              <p
                v-for="film in [...match.films].sort(
                  (a, b) => Number(b === match.winner) - Number(a === match.winner),
                )"
                :key="film.id"
                class="recap__film"
                :class="{ 'recap__film--won': film === match.winner }"
              >
                <span class="recap__year lfs-text-label-small">{{ film.year }}</span>
                <span class="recap__title" :title="film.title">{{ film.title }}</span>
                <template v-if="film === match.winner && !match.bye">
                  <GameIcon name="check" /><span class="sr-only">won</span>
                </template>
              </p>
              <p v-if="match.bye" class="recap__film">
                <span class="recap__year" />
                <span class="recap__title">Bye: straight through</span>
              </p>
            </div>
          </li>
        </ol>
      </section>
    </div>

    <button
      v-if="earlyCount > 0 && !showEarly"
      type="button"
      class="recap__more lfs-text-label-button"
      @click="showRounds"
    >
      {{ earlyLabel }}<GameIcon name="chevron-down" />
    </button>
  </section>
</template>

<style>
.recap {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--lfs-space-3);
  width: 100%;
}

.recap__rounds {
  display: flex;
  flex-direction: column;
  gap: var(--lfs-space-3);
  width: 100%;
  max-width: 480px;
}

.recap__champion {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--lfs-space-2);
}

/* On a phone, the champion comes before the final's own heading. */
.recap__round--final {
  display: flex;
  flex-direction: column;
}

.recap__round--final .recap__champion {
  order: -1;
  margin-bottom: var(--lfs-space-3);
}

.recap__champion .poster-card {
  width: 104px;
}

.recap__label {
  margin: 0;
  color: var(--lfs-color-text-brass);
}

.recap__path {
  margin: 0;
  color: var(--lfs-color-text-secondary);
}

.recap__matches {
  display: flex;
  flex-direction: column;
  gap: var(--lfs-space-2);
  margin: var(--lfs-space-2) 0 0;
  padding: 0;
  list-style: none;
}

.recap__match {
  display: flex;
  flex-direction: column;
  gap: var(--lfs-space-1);
  padding: var(--lfs-space-2) var(--lfs-space-3);
  border: var(--lfs-border-thin) solid var(--lfs-color-border-subtle);
  border-radius: var(--lfs-radius-md);
  background: var(--lfs-color-bg-surface);
}

.recap__film {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--lfs-space-2);
  margin: 0;
  color: var(--lfs-color-text-muted);
}

.recap__film--won {
  color: var(--lfs-color-text-primary);
}

.recap__year {
  flex: none;
  width: 38px;
}

.recap__film--won .recap__year,
.recap__film .game-icon {
  color: var(--lfs-color-text-brass);
}

.recap__title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.recap__film .game-icon {
  width: 16px;
  height: 16px;
}

.recap__more {
  display: flex;
  align-items: center;
  gap: var(--lfs-space-2);
  height: 52px;
  padding: 0 var(--lfs-space-6);
  border: 0;
  border-radius: var(--lfs-radius-md);
  background: none;
  color: var(--lfs-color-text-brass);
  cursor: pointer;
}

.recap__more:hover {
  background: var(--lfs-color-bg-raised);
}

@media (max-width: 1199px) {
  .recap__round--early:not(.recap__round--shown) {
    display: none;
  }
}

/* The bracket: one column a round, each match level with the two that fed it. */
@media (min-width: 1200px) {
  .recap__rounds {
    position: relative;
    flex-direction: row-reverse;
    justify-content: center;
    gap: min(var(--lfs-space-6), 1.2vw);
    max-width: none;
    padding-top: var(--lfs-space-3);
  }

  .recap__round {
    display: flex;
    flex: 0 1 232px;
    flex-direction: column;
    min-width: 0;
  }

  .recap__matches {
    flex: 1;
    gap: 0;
    margin-top: var(--lfs-space-3);
  }

  .recap__slot {
    display: flex;
    flex: 1 0 72px;
    flex-direction: column;
    justify-content: center;
  }

  /* The champion and the final stay in view beside a bracket taller than the screen. */
  .recap__round--final {
    position: sticky;
    top: var(--lfs-space-3);
    align-self: flex-start;
  }

  .recap__round--final .recap__champion {
    order: 0;
    margin: var(--lfs-space-3) 0 0;
  }

  .recap__round--final .recap__matches {
    flex: none;
  }

  .recap__more {
    display: none;
  }
}
</style>

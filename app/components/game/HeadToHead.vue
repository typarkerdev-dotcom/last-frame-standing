<script setup lang="ts">
import type { FinalsStage } from '#shared/utils/finals'
import type { Film } from '#shared/utils/run'

// One match of the gauntlet. A tap on a poster sends that film through, and in the
// final it crowns it.
const props = defineProps<{
  stage: Extract<FinalsStage, { name: 'match' }>
  /** The decades a film won, by film id. */
  decadesWon: Map<number, number>
  /** The film the crowning reveal has taken off this screen. */
  crowned?: Film
  active: boolean
  accept: () => boolean
  news: string
}>()
const emit = defineEmits<{
  pick: [film: Film]
  /** The final's pick. `from` is where its poster is, so the reveal can start there. */
  crown: [film: Film, from: DOMRect]
}>()

const { lit, light } = useLitPick((film) => emit('pick', film))

const isFinal = computed(() => props.stage.round === props.stage.roundCount)
const caption = computed(() => {
  const { round, roundCount, match, matchCount } = props.stage
  const name = ['', 'Semifinal', 'Quarterfinal'][roundCount - round] ?? 'Match'
  return `${name} ${match} of ${matchCount}`
})

function pick(film: Film, event: MouseEvent) {
  if (!props.accept()) return
  if (!isFinal.value) return light(film)
  const poster = (event.currentTarget as HTMLElement).querySelector('.poster-card__case')!
  emit('crown', film, poster.getBoundingClientRect())
}
</script>

<template>
  <section class="match" :class="{ 'match--final': isFinal }">
    <GameFinalsHeader
      v-if="isFinal"
      eyebrow="The final"
      heading="PICK THE LAST FRAME STANDING"
      sign="FINAL"
      caption="The gauntlet"
      outcome="to crown it"
      wide
      :active="active"
      :news="news"
    />
    <GameFinalsHeader
      v-else
      :eyebrow="`Round ${stage.round} · ${caption}`"
      heading="WHICH FILM GOES ON?"
      :sign="`ROUND ${stage.round}`"
      :caption="caption"
      outcome="to send it on"
      wide
      :active="active"
      :news="news"
    />
    <div class="match__films" role="group" aria-label="Pick one of two films">
      <template v-for="(film, i) in stage.films" :key="film.id">
        <span v-if="i === 1" class="match__vs lfs-text-label-marquee" aria-hidden="true">VS</span>
        <button
          type="button"
          class="match__film film-button"
          :class="{
            'film-button--won': lit?.id === film.id,
            'film-button--lost': lit && lit.id !== film.id,
          }"
          @click="pick(film, $event)"
        >
          <span class="match__year lfs-text-label-marquee">
            <template v-if="isFinal && decadesWon.has(film.id)">
              <GameIcon name="star" />{{ film.year }} · {{ decadesWon.get(film.id) }}s winner
            </template>
            <template v-else>{{ film.year }}</template>
          </span>
          <GamePosterCard
            :film="film"
            large
            :action="isFinal ? 'Crown' : 'Pick'"
            :won="lit?.id === film.id"
            :taken="crowned?.id === film.id"
          />
        </button>
      </template>
    </div>
  </section>
</template>

<style>
.match {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--lfs-space-3);
}

.match__films {
  /* Two across, and short enough to fit under the header, but never too small to see when
     zoomed in. */
  --card: max(112px, min(160px, (100vw - 72px) / 2, (100svh - 330px) / 1.5));

  display: flex;
  align-items: flex-start;
  justify-content: center;
  gap: 6px;
}

/* The final's headline takes two lines on a phone. */
@media (max-width: 899px) {
  .match--final .match__films {
    --card: max(112px, min(160px, (100vw - 72px) / 2, (100svh - 372px) / 1.5));
  }
}

.match .match__film {
  flex-direction: column;
  align-items: center;
  gap: var(--lfs-space-2);
  width: var(--card);
  animation: match-in-left 280ms cubic-bezier(0.2, 0, 0.2, 1) backwards;
}

.match .match__vs ~ .match__film {
  animation-name: match-in-right;
}

.match__year {
  display: flex;
  align-items: center;
  gap: var(--lfs-space-1);
  color: var(--lfs-color-text-brass);
  white-space: nowrap;
  text-transform: none;
}

/* Narrow posters, where "2001 · 2000s winner" would run into the film beside it. */
@media (max-width: 359px), (max-width: 899px) and (max-height: 645px) {
  .match--final .match__year {
    font-size: 0.8125rem;
    letter-spacing: 0;
  }
}

.match__year .game-icon {
  width: 14px;
  height: 14px;
}

/* Level with the middle of the posters. */
.match__vs {
  width: 20px;
  margin-top: calc(38px + var(--card) * 0.75);
  color: var(--lfs-color-text-brass);
  text-align: center;
  animation: match-vs 280ms cubic-bezier(0.3, 1.6, 0.6, 1) 120ms backwards;
}

@media (min-width: 900px) {
  .match {
    gap: var(--lfs-space-4);
  }

  .match__films {
    --card: 160px;

    gap: var(--lfs-space-12);
  }
}

@media (min-width: 900px) and (max-height: 889px) {
  .match__films {
    --card: 130px;
  }
}

@keyframes match-in-left {
  from {
    opacity: 0;
    transform: translateX(-32px);
  }
}

@keyframes match-in-right {
  from {
    opacity: 0;
    transform: translateX(32px);
  }
}

@keyframes match-vs {
  from {
    opacity: 0;
    transform: scale(0.4);
  }
}

@media (prefers-reduced-motion: reduce) {
  .match .match__film,
  .match__vs,
  .match .match__vs ~ .match__film {
    animation: none;
  }
}
</style>

<script setup lang="ts">
import { decadesOf, decadeWinners } from '#shared/utils/finals'
import type { Run } from '#shared/utils/run'

// A look at every decade's winner before the gauntlet, with a note on any decade
// that had no pick to make.
const props = defineProps<{ run: Run; active: boolean }>()

const winners = computed(() => decadeWinners(props.run))
const count = computed(() => props.run.keepers.length)
const prompt = computed(() =>
  count.value === 1
    ? 'You kept one film, so it takes the crown without a match.'
    : `Your decade winners. Next, all ${count.value} keepers face off.`,
)

const list = new Intl.ListFormat('en')
const notes = computed(() => {
  const decades = decadesOf(props.run)
  const alone = decades
    .filter((d) => d.keepers.length === 1)
    .map((d) => `The ${d.decade}s had one keeper, so ${d.keepers[0]!.title} won without a pick.`)
  const empty = decades.filter((d) => d.keepers.length === 0).map((d) => `${d.decade}s`)
  if (empty.length === 0) return alone
  const skipped = empty.length === 1 ? 'that decade was' : 'those decades were'
  return [...alone, `The ${list.format(empty)} had no keepers, so ${skipped} skipped.`]
})
</script>

<template>
  <section class="winners" :class="{ 'winners--many': winners.length > 3 }">
    <GameFinalsHeader
      eyebrow="Decade finals"
      heading="Winners"
      sign="WINNERS"
      caption="Decade finals"
      :prompt="prompt"
      sign-on-phone
      wide
      :active="active"
    />
    <ul class="winners__list">
      <li
        v-for="({ decade, film }, i) in winners"
        :key="decade"
        class="winners__winner"
        :style="{ animationDelay: `${i * 70}ms` }"
      >
        <span class="winners__decade lfs-text-label-marquee">{{ decade }}s</span>
        <GamePosterCard :film="film" badge="Winner" credit />
      </li>
    </ul>
    <p v-if="notes.length > 0" class="winners__note lfs-text-body-s">
      <GameIcon name="info" />
      <span>{{ notes.join(' ') }}</span>
    </p>
  </section>
</template>

<style>
.winners {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--lfs-space-3);
  width: 100%;
}

.winners__list {
  --card: min(104px, (100vw - 40px - 2 * var(--lfs-space-3)) / 3);

  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--lfs-space-4) min(19px, (100vw - 40px - 3 * var(--card)) / 2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.winners__winner {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--lfs-space-2);
  width: var(--card);
  animation: finals-rise 360ms cubic-bezier(0.2, 0, 0.2, 1) backwards;
}

.winners__decade {
  color: var(--lfs-color-text-brass);
  text-transform: none;
}

.winners__note {
  display: flex;
  align-items: center;
  gap: var(--lfs-space-2);
  max-width: 560px;
  margin: 0;
  padding: var(--lfs-space-2) var(--lfs-space-3);
  border: var(--lfs-border-thin) solid var(--lfs-color-border-subtle);
  border-radius: var(--lfs-radius-md);
  background: var(--lfs-color-bg-surface);
  color: var(--lfs-color-text-secondary);
}

.winners__note .game-icon {
  width: 20px;
  height: 20px;
  color: var(--lfs-color-decor-brass);
}

/* More than three decades take two rows on a phone, or one row of small posters
   on a short one. */
@media (max-width: 899px) {
  .winners--many .winners__list {
    --card: 88px;
  }

  .winners--many .year-sign {
    --sign-scale: 0.6;
  }
}

@media (max-width: 899px) and (max-height: 809px) {
  .winners--many .winners__list {
    --card: min(64px, (100vw - 72px) / 5);

    gap: var(--lfs-space-2);
  }

  .winners--many .poster-card__title {
    font-size: var(--lfs-text-caption-font-size);
  }

  .winners--many .poster-card__badge,
  .winners--many .poster-card__credit {
    display: none;
  }
}

@media (min-width: 900px) {
  .winners {
    gap: var(--lfs-space-4);
  }

  .winners__list {
    --card: min(160px, (100vw - 40px - 4 * var(--lfs-space-6)) / 5);

    flex-wrap: nowrap;
    gap: min(var(--lfs-space-12), (100vw - 40px - 5 * var(--card)) / 4);
  }

  .winners__winner {
    gap: var(--lfs-space-3);
  }
}

/* Leaves room for the note above the buttons. */
@media (min-width: 900px) and (min-height: 890px) and (max-height: 999px) {
  .winners .year-sign {
    --sign-scale: 1.1;
  }
}

@media (min-width: 900px) and (max-height: 889px) {
  .winners__list {
    --card: 120px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .winners__winner {
    animation: none;
  }
}
</style>

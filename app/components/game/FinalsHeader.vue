<script setup lang="ts">
// The top of each finals screen: a marquee sign on a wide screen, and plain words
// on a phone, where the posters need the room.
const props = defineProps<{
  /** Stands in for the sign on a phone. */
  eyebrow?: string
  /** The big line. On a screen with a pick, it says what to do. */
  heading?: string
  /** The sign's big word, and the small line over it. */
  sign?: string
  caption?: string
  prompt?: string
  /** What a pick on a poster does, such as "to send it on". Adds "Tap a poster" or "Click a poster". */
  outcome?: string
  /** Use the wide sign, for a word longer than a year. */
  wide?: boolean
  /** Whether this screen is in play, not waiting behind a reveal. */
  active: boolean
  /** What the last move did, for screen readers. */
  news?: string
}>()

useScreenFocus(useTemplateRef<HTMLElement>('header'), () => props.active)
const id = useId()
const describedBy = `${id}-news ${id}-eyebrow ${id}-prompt`
</script>

<template>
  <header ref="header" class="finals-header" :class="{ 'finals-header--sign-only': !heading }">
    <GameYearSign
      v-if="sign"
      class="finals-header__sign"
      :tag="heading ? 'p' : 'h1'"
      :aria-describedby="heading ? undefined : describedBy"
      :text="sign"
      :caption="caption"
      :wide="wide"
    />
    <p v-if="eyebrow" :id="`${id}-eyebrow`" class="finals-header__eyebrow lfs-text-label-eyebrow">
      {{ eyebrow }}
    </p>
    <h1 v-if="heading" class="finals-header__heading" tabindex="-1" :aria-describedby="describedBy">
      {{ heading }}
    </h1>
    <p :id="`${id}-news`" class="sr-only">{{ news }}</p>
    <p
      :id="`${id}-prompt`"
      class="finals-header__prompt"
      :class="{ 'finals-header__prompt--action': outcome }"
    >
      <template v-if="outcome"> <GameTapOrClick /> a poster {{ outcome }} </template>
      <template v-else>{{ prompt }}</template>
    </p>
  </header>
</template>

<style>
.finals-header {
  display: flex;
  flex: none;
  flex-direction: column;
  align-items: center;
  gap: var(--lfs-space-1);
  text-align: center;
}

.finals-header__eyebrow,
.finals-header__heading,
.finals-header__prompt {
  margin: 0;
}

.finals-header__eyebrow {
  color: var(--lfs-color-text-brass);
}

/* The s in 1980s stays small, as on the sign, so the text brings its own capitals. */
.finals-header__heading {
  color: var(--lfs-color-text-on-velvet);
  font-size: min(var(--lfs-text-heading-h2-font-size), 8.4vw);
  text-transform: none;
}

.finals-header__prompt {
  color: var(--lfs-color-text-secondary);
  font-size: var(--lfs-text-body-s-font-size);
  text-wrap: balance;
}

/* An instruction, so it's brighter than a note. */
.finals-header__prompt--action {
  color: var(--lfs-color-text-brass-light);
  font-size: var(--lfs-text-body-m-font-size);
}

.finals-header--sign-only {
  gap: var(--lfs-space-3);
}

@media (max-width: 899px) {
  .finals-header:not(.finals-header--sign-only) .finals-header__sign {
    display: none;
  }
}

@media (max-width: 899px) and (min-height: 810px) {
  .finals-header--sign-only .year-sign {
    --sign-scale: 1;
  }
}

@media (min-width: 900px) {
  .finals-header__heading {
    font-size: var(--lfs-text-heading-h1-font-size);
  }

  .finals-header__sign {
    margin-bottom: var(--lfs-space-3);
  }

  .finals-header__sign ~ .finals-header__eyebrow {
    display: none;
  }

  .finals-header--sign-only {
    gap: var(--lfs-space-1);
  }

  .finals-header__prompt--action {
    font-size: var(--lfs-text-body-l-font-size);
  }
}

/* A smaller sign, so the instruction stands out and the buttons still fit. */
@media (min-width: 900px) and (min-height: 890px) and (max-height: 1099px) {
  .finals-header .year-sign {
    --sign-scale: 1.1;
  }
}

@media (min-width: 900px) and (max-height: 739px) {
  .finals-header__sign {
    margin-bottom: 0;
  }
}
</style>

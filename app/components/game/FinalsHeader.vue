<script setup lang="ts">
// The top of each finals screen: a marquee sign on a wide screen, and plain words
// on a phone, where the posters need the room.
const props = defineProps<{
  eyebrow: string
  heading: string
  /** The sign's big word, and the small line over it. */
  sign: string
  caption: string
  prompt: string
  /** Show the sign on a phone too. */
  signOnPhone?: boolean
  /** Use the wide sign, for a word longer than a year. */
  wide?: boolean
  /** Whether this screen is in play, not waiting behind a reveal. */
  active: boolean
}>()

// Tell screen readers and keyboards that a new screen has started.
const header = useTemplateRef<HTMLElement>('header')
function announce() {
  if (props.active) header.value?.focus({ preventScroll: true })
}
onMounted(announce)
watch(() => props.active, announce, { flush: 'post' })
</script>

<template>
  <header
    ref="header"
    class="finals-header"
    :class="{ 'finals-header--sign': signOnPhone }"
    tabindex="-1"
  >
    <GameYearSign class="finals-header__sign" :text="sign" :caption="caption" :wide="wide" />
    <div class="finals-header__words">
      <p class="finals-header__eyebrow lfs-text-label-eyebrow">{{ eyebrow }}</p>
      <h1 class="finals-header__heading">{{ heading }}</h1>
    </div>
    <p class="finals-header__prompt lfs-text-body-s">{{ prompt }}</p>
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

.finals-header:focus {
  outline: none;
  box-shadow: none;
}

.finals-header__words {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--lfs-space-1);
}

.finals-header__eyebrow,
.finals-header__heading,
.finals-header__prompt {
  margin: 0;
}

.finals-header__eyebrow {
  color: var(--lfs-color-text-brass);
}

/* The s in 1980s stays small, as on the sign. */
.finals-header__heading {
  text-transform: none;
}

.finals-header__prompt {
  text-wrap: balance;
  color: var(--lfs-color-text-secondary);
}

.finals-header--sign {
  gap: var(--lfs-space-3);
}

.finals-header--sign .finals-header__words {
  display: none;
}

@media (max-width: 899px) {
  .finals-header:not(.finals-header--sign) .finals-header__sign {
    display: none;
  }
}

@media (max-width: 899px) and (min-height: 810px) {
  .finals-header--sign .year-sign {
    --sign-scale: 1;
  }
}

@media (min-width: 900px) {
  .finals-header {
    gap: var(--lfs-space-4);
  }

  .finals-header__words {
    display: none;
  }
}

@media (min-width: 900px) and (max-height: 739px) {
  .finals-header {
    gap: var(--lfs-space-2);
  }
}
</style>

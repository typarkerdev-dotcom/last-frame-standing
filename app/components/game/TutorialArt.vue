<script setup lang="ts">
// A made-up movie poster for the tutorial, so it loads at once and favors no real
// film. Each number is one of five pictures in one of four color sets.
const props = defineProps<{ film: number }>()
const picture = computed(() => props.film % 5)
</script>

<template>
  <svg
    class="poster-card__art tutorial-art"
    :class="`tutorial-art--${film % 4}`"
    viewBox="0 0 60 90"
    preserveAspectRatio="xMidYMid slice"
  >
    <rect class="tutorial-art__back" width="60" height="90" />
    <!-- Moon over hills -->
    <template v-if="picture === 0">
      <circle class="tutorial-art__light" cx="38" cy="26" r="13" />
      <path class="tutorial-art__shape" d="M0 62 18 42 32 58 44 46 60 64V90H0Z" />
    </template>
    <!-- Lighthouse -->
    <template v-else-if="picture === 1">
      <path class="tutorial-art__light" d="M30 26 0 10V34ZM30 26 60 10V34Z" opacity=".7" />
      <path class="tutorial-art__shape" d="M25 30H35L39 76H21ZM24 20H36V30H24ZM0 74H60V90H0Z" />
      <circle class="tutorial-art__light" cx="30" cy="25" r="3.5" />
    </template>
    <!-- Road into the sun -->
    <template v-else-if="picture === 2">
      <circle class="tutorial-art__light" cx="30" cy="42" r="16" />
      <path class="tutorial-art__shape" d="M0 46H60V90H0Z" />
      <path class="tutorial-art__light" d="M29 50H31L32 60H28ZM27.500 65H32.500L34 78H26Z" />
    </template>
    <!-- City at night -->
    <template v-else-if="picture === 3">
      <path class="tutorial-art__shape" d="M0 50H12V36H24V56H30V22H42V44H50V34H60V90H0Z" />
      <path
        class="tutorial-art__light"
        d="M15 42H18V46H15ZM34 28H38V32H34ZM34 40H38V44H34ZM53 42H56V46H53ZM5 58H8V62H5ZM18 64H21V68H18ZM44 54H47V58H44Z"
      />
    </template>
    <!-- Eye -->
    <template v-else>
      <path class="tutorial-art__shape" d="M4 42Q30 12 56 42Q30 72 4 42Z" />
      <circle class="tutorial-art__light" cx="30" cy="42" r="11" />
      <circle class="tutorial-art__back" cx="30" cy="42" r="5" />
    </template>
    <path class="tutorial-art__light" d="M12 79H48V81H12ZM20 84H40V85H20Z" />
  </svg>
</template>

<style>
.tutorial-art--0 {
  --art-back: var(--lfs-color-velvet-700);
  --art-shape: var(--lfs-color-velvet-900);
  --art-light: var(--lfs-color-brass-300);
}

.tutorial-art--1 {
  --art-back: var(--lfs-color-brass-600);
  --art-shape: var(--lfs-color-velvet-900);
  --art-light: var(--lfs-color-ivory-100);
}

.tutorial-art--2 {
  --art-back: var(--lfs-color-umber-400);
  --art-shape: var(--lfs-color-ink-800);
  --art-light: var(--lfs-color-velvet-300);
}

.tutorial-art--3 {
  --art-back: var(--lfs-color-ivory-400);
  --art-shape: var(--lfs-color-velvet-800);
  --art-light: var(--lfs-color-ivory-100);
}

.tutorial-art__back {
  fill: var(--art-back);
}

.tutorial-art__shape {
  fill: var(--art-shape);
}

.tutorial-art__light {
  fill: var(--art-light);
}
</style>

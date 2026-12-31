<script setup lang="ts">
import { PORTFOLIO_URL } from '#shared/utils/portfolio'

// The frame every game screen shares: marquee lights, the progress strip during
// a run, and the bar with the game's name. It fills the visible screen, so the
// site footer sits just below it.
defineProps<{
  /** Quiet text on the right, such as "Year 3 of 34". */
  status?: string
  /** Quiet text before the status, such as the genre track. On a phone it's above it. */
  track?: string
  /** Share of the run done, 0 to 1. Leave out for no strip. */
  progress?: number
  /** Leaves out the "How to play" button, for the tutorial itself. */
  noHelp?: boolean
  /**
   * Puts the way back to the portfolio in the bar. For the screens before and after a run:
   * during one, it would look like a way back to the last year.
   */
  portfolio?: boolean
}>()

// The tutorial's last button sits over the screen's own, so a double tap on it must
// not also press what's underneath.
const settling = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined
function settle() {
  settling.value = true
  clearTimeout(timer)
  timer = setTimeout(() => (settling.value = false), 500)
}
onUnmounted(() => clearTimeout(timer))
</script>

<template>
  <div class="game-shell" :class="{ 'game-shell--settling': settling }">
    <div class="game-shell__lights" aria-hidden="true" />
    <div v-if="progress !== undefined" class="game-shell__strip" aria-hidden="true">
      <div class="game-shell__fill" :style="{ width: `${progress * 100}%` }" />
    </div>
    <header class="game-shell__bar" :class="{ 'game-shell__bar--portfolio': portfolio }">
      <a v-if="portfolio" :href="PORTFOLIO_URL" class="game-shell__portfolio lfs-text-label-small">
        <GameIcon name="chevron-left" />Portfolio
      </a>
      <p class="game-shell__name lfs-text-heading-h3">Last Frame Standing</p>
      <p v-if="status" class="game-shell__status lfs-text-label-small">
        <template v-if="track">
          <span class="game-shell__track">{{ track }}</span>
          <span class="game-shell__dot"> · </span>
        </template>
        <span>{{ status }}</span>
      </p>
      <GameHowToPlay v-if="!noHelp" @closing="settle" />
    </header>
    <slot />
  </div>
</template>

<style>
.game-shell {
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  min-height: 100svh;
}

.game-shell--settling {
  pointer-events: none;
}

/* Figma's Marquee lights: a 9px brass bulb every 20px, over a brass edge. */
.game-shell__lights {
  flex: none;
  height: 32px;
  border-bottom: var(--lfs-border-heavy) solid var(--lfs-color-decor-brass);
  background: radial-gradient(
      circle at 10px 15px,
      var(--lfs-color-decor-brass-light) 4px,
      transparent 5px
    )
    5.5px 0 / 20px 30px var(--lfs-color-bg-velvet-deep);
}

.game-shell__strip {
  flex: none;
  height: 3px;
  background: var(--lfs-color-border-subtle);
}

.game-shell__fill {
  height: 100%;
  background: var(--lfs-color-decor-brass);
  transition: width 200ms ease-out;
}

.game-shell__bar {
  display: flex;
  flex: none;
  align-items: center;
  gap: var(--lfs-space-3);
  height: 56px;
  padding: 0 var(--lfs-space-5);
}

.game-shell__name {
  margin: 0 auto 0 0;
  color: var(--lfs-color-text-brass);
  white-space: nowrap;
}

.game-shell__portfolio {
  display: flex;
  flex: none;
  align-items: center;
  gap: var(--lfs-space-1);
  height: 40px;
  color: var(--lfs-color-text-primary);
  text-decoration: none;
}

.game-shell__portfolio:hover {
  text-decoration: underline;
}

.game-shell__portfolio .game-icon {
  color: var(--lfs-color-text-brass);
}

.game-shell__status {
  margin: 0;
  color: var(--lfs-color-text-secondary);
  text-align: right;
  white-space: nowrap;
}

/* Two short lines on a phone, where one long one would run into the game's name. */
@media (max-width: 899px) {
  .game-shell__status > span {
    display: block;
    line-height: 1.3;
  }

  /* So a long one, such as "Gauntlet · Round 1 of 5", fits beside the button. */
  .game-shell__status {
    white-space: normal;
    text-wrap: balance;
  }

  .game-shell__status > .game-shell__dot {
    position: absolute;
    opacity: 0;
  }

  /* No room for both, and these screens' headings say the same as their status. */
  .game-shell__bar--portfolio .game-shell__status {
    display: none;
  }
}

/* The buttons stay in view at the bottom of the screen. */
.game-actions {
  position: sticky;
  bottom: 0;
  z-index: 1;
  display: flex;
  flex: none;
  justify-content: center;
  gap: var(--lfs-space-3);
  padding: var(--lfs-space-5);
  border-top: var(--lfs-border-thin) solid var(--lfs-color-border-subtle);
  background: var(--lfs-color-bg-canvas);
}

.game-message {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--lfs-space-4);
  padding: var(--lfs-space-6) var(--lfs-space-5);
  text-align: center;
}

.game-message > * {
  margin: 0;
}

.game-message .game-button {
  flex: none;
  min-width: 240px;
}

@media (min-width: 900px) {
  .game-shell__bar {
    padding-inline: min(8.33vw, 120px);
  }

  .game-shell__portfolio {
    margin-right: var(--lfs-space-3);
  }

  .game-actions {
    gap: var(--lfs-space-4);
  }

  .game-actions .game-button {
    flex: none;
    width: 240px;
  }
}

/* Phones with the browser's own bars showing, and short laptop windows. */
@media (max-width: 899px) and (max-height: 809px), (min-width: 900px) and (max-height: 739px) {
  .game-shell__bar {
    height: 44px;
  }

  .game-actions {
    padding-block: var(--lfs-space-3);
  }
}

/* The smallest phones drop the lights. */
@media (max-width: 899px) and (max-height: 645px) {
  .game-shell__lights {
    display: none;
  }
}

/* Zoomed in, or a phone on its side: buttons that stay put would hide most of the screen. */
@media (max-height: 480px) {
  .game-actions {
    position: static;
  }
}

/* The narrowest screens, such as a laptop zoomed to 400%: words wrap in place of running off. */
@media (max-width: 359px) {
  .game-shell__bar {
    gap: var(--lfs-space-2);
  }

  .game-shell__name {
    font-size: 1.125rem;
  }

  .game-shell__status,
  .game-actions .game-button {
    white-space: normal;
  }

  .game-shell__status {
    text-wrap: balance;
  }

  .game-actions .game-button {
    line-height: 1.2;
  }
}

@media (prefers-reduced-motion: reduce) {
  .game-shell__fill {
    transition: none;
  }
}
</style>

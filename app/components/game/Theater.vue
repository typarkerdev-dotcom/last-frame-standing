<script setup lang="ts">
// Figma's title screen art: the sky, the searchlights and the Theater facade, drawn in the
// facade's own 680 x 612. Only the lights move. Inside `.title--still` they hold where they are.

/** Where the stars are, in percent of the sky. A `*` is a big one. The two groups twinkle in turn. */
const stars = [
  '0.1 57.3 *, 73.0 33.1, 75.6 33.8, 81.7 15.1, 69.9 3.5, 92.4 50.3 *, 92.4 42.8, 91.3 ' +
    '56.4, 83.8 20.7, 42.9 18.4, 73.0 54.6 *, 56.1 31.7, 91.0 3.5, 66.5 57.4, 40.6 17.7, ' +
    '33.4 33.2 *, 90.7 28.5, 63.5 32.1, 94.0 24.7, 58.7 21.9, 79.6 54.6 *, 7.8 25.3, 99.7 ' +
    '13.8, 45.8 36.9, 88.5 55.3, 76.2 17.3 *, 7.7 0.2, 74.2 30.5, 88.3 14.7, 11.9 30.5, ' +
    '63.8 57.4 *, 18.9 60.2, 26.7 13.9, 5.3 47.8, 49.9 2.1, 13.2 42.9 *, 88.4 53.5, 76.6 ' +
    '26.1, 88.3 24.8, 88.8 34.8, 73.6 21.0 *, 19.9 19.4, 63.3 54.2, 64.6 8.5, 77.2 58.8, ' +
    '44.8 10.5 *, 56.2 31.5, 75.2 1.7, 20.3 44.9, 66.0 26.7, 82.4 57.0 *, 96.0 1.7, 72.5 ' +
    '55.8, 8.1 6.8, 60.6 58.8 ',
  '29.0 13.2, 33.0 46.7, 68.6 39.6 *, 37.5 44.0, 68.5 29.1, 12.3 31.9, 64.4 35.9, 37.3 ' +
    '21.0 *, 15.3 18.6, 93.8 34.7, 5.9 17.1, 42.2 12.1, 36.7 21.5 *, 51.5 10.4, 36.5 ' +
    '26.4, 61.5 14.6, 86.4 39.5, 50.6 42.9 *, 70.9 15.7, 33.1 24.4, 11.2 50.9, 15.4 4.9, ' +
    '63.3 9.1 *, 13.8 57.3, 88.6 56.4, 1.1 15.5, 61.7 14.5, 68.9 15.0 *, 37.5 55.6, 0.4 ' +
    '56.7, 2.2 55.9, 56.6 42.2, 21.0 35.2 *, 70.1 44.4, 11.1 57.1, 89.4 2.4, 99.3 59.3, ' +
    '24.9 45.3 *, 23.5 25.2, 35.2 38.6, 72.6 26.3, 98.6 61.8, 91.9 12.6 *, 49.8 34.7, ' +
    '48.3 11.7, 66.3 32.5, 75.8 22.6, 30.0 33.8 *, 29.2 14.7, 7.6 48.0, 91.1 42.3, 76.3 ' +
    '37.4, 3.8 8.6 *, 8.5 0.7, 19.3 8.4 ',
].map((group) =>
  group.split(', ').map((star) => {
    const [x, y, big] = star.trim().split(' ')
    return { cx: `${x}%`, cy: `${y}%`, r: big ? 1.6 : 0.9 }
  }),
)

/** The marquee's bulbs in three layers. One layer is lit at a time, so the light runs along. */
const bulbs = [0, 1, 2].map((layer) => {
  const row = (count: number, x: number, y: number) =>
    Array.from({ length: count }, (_, i) => ({ cx: x + 18.7 * i, cy: y })).filter(
      (_, i) => i % 3 === layer,
    )
  return [
    ...row(30, 68, 261.8),
    ...row(31, 51, 328.1),
    { cx: 42.5, cy: [297.5, 280.5, 314.5][layer]! },
    { cx: 637.5, cy: [314.5, 297.5, 280.5][layer]! },
  ]
})
</script>

<template>
  <div class="theater" aria-hidden="true">
    <svg v-for="(group, i) in stars" :key="i" class="theater__stars">
      <circle v-for="(star, j) in group" :key="j" v-bind="star" />
    </svg>
    <div class="theater__beam theater__beam--left" />
    <div class="theater__beam theater__beam--middle" />
    <div class="theater__beam theater__beam--right" />
    <div class="theater__street" />

    <div class="theater__facade">
      <svg viewBox="0 9.35 680 612">
        <defs>
          <linearGradient id="theater-window" x2="0" y2="1">
            <stop class="brass-300" stop-opacity="0.55" />
            <stop class="brass-700" offset="1" stop-opacity="0.25" />
          </linearGradient>
          <linearGradient id="theater-wall">
            <stop class="ink-850" />
            <stop class="ink-700" offset="0.5" />
            <stop class="ink-850" offset="1" />
          </linearGradient>
          <radialGradient id="theater-pool">
            <stop class="brass-300" stop-opacity="0.35" />
            <stop class="brass-300" offset="1" stop-opacity="0" />
          </radialGradient>
          <linearGradient id="theater-case" x2="0" y2="1">
            <stop class="brass-300" />
            <stop class="brass-700" offset="1" />
          </linearGradient>
          <linearGradient id="theater-shine" x2="0" y2="1">
            <stop stop-color="#ffe6b3" stop-opacity="0.18" />
            <stop offset="1" stop-color="#ffe6b3" stop-opacity="0" />
          </linearGradient>
          <linearGradient id="theater-door" x2="0" y2="1">
            <stop class="brass-300" stop-opacity="0.95" />
            <stop class="brass-600" offset="1" stop-opacity="0.85" />
          </linearGradient>
          <clipPath id="theater-art">
            <rect x="100.3" y="444.55" width="78.2" height="117.3" rx="2.06" />
          </clipPath>
          <filter id="theater-glow" x="-300%" y="-300%" width="700%" height="700%">
            <feDropShadow
              dx="0"
              dy="0"
              stdDeviation="5"
              flood-color="#e8d2a2"
              flood-opacity="0.85"
            />
          </filter>
          <filter id="theater-sign-glow" x="-5%" y="-40%" width="110%" height="180%">
            <feDropShadow
              dx="0"
              dy="0"
              stdDeviation="5.1"
              flood-color="#e8d2a2"
              flood-opacity="0.55"
            />
          </filter>
        </defs>

        <!-- Tower -->
        <path class="ink-700" d="M289 43.35H391L399.5 68.85V187.85H280.5V68.85Z" />
        <path class="ink-850" d="M340 43.35H391L399.5 68.85V187.85H340Z" />
        <rect x="314.5" y="75.65" width="51" height="93.5" rx="25.5" fill="url(#theater-window)" />
        <path class="theater__trim brass-500" d="M299.2 68.85L340 53.55L380.8 68.85" />
        <rect class="brass-500" x="337.45" y="19.55" width="5.1" height="27.2" />
        <circle class="brass-300" cx="340" cy="17.85" r="5.95" filter="url(#theater-glow)" />

        <!-- Building -->
        <path
          fill="url(#theater-wall)"
          d="M76.5 221.85H127.5V192.1H212.5V170.85H467.5V192.1H552.5V221.85H603.5V587.35H76.5Z"
        />
        <path
          class="theater__trim brass-700"
          d="M76.5 221.85H127.5V192.1H212.5V170.85H467.5V192.1H552.5V221.85H603.5"
        />
        <path class="ink-850" d="M76.5 221.85h18.7v365.5h-18.7ZM584.8 221.85h18.7v365.5h-18.7Z" />
        <g fill="url(#theater-window)">
          <rect x="144.5" y="209.95" width="37.4" height="47.6" rx="18.7" />
          <rect x="209.1" y="198.05" width="37.4" height="59.5" rx="18.7" />
          <rect x="433.5" y="198.05" width="37.4" height="59.5" rx="18.7" />
          <rect x="498.1" y="209.95" width="37.4" height="47.6" rx="18.7" />
        </g>
        <path class="brass-500" d="M272.85 179.35h1.7v78.2h-1.7ZM405.45 179.35h1.7v78.2h-1.7Z" />
        <ellipse cx="340" cy="442.85" rx="280.5" ry="144.5" fill="url(#theater-pool)" />

        <!-- Poster cases -->
        <g v-for="x in [0, 401.2]" :key="x" :transform="`translate(${x} 0)`">
          <rect
            x="93.5"
            y="437.75"
            width="91.8"
            height="130.9"
            rx="5.1"
            fill="url(#theater-case)"
          />
          <g clip-path="url(#theater-art)">
            <rect class="velvet-900" x="100.3" y="444.55" width="78.2" height="117.3" />
            <circle class="brass-500" cx="152.78" cy="479.54" r="14.41" />
            <ellipse class="ink-900" cx="139.4" cy="556.71" rx="62.77" ry="26.75" />
            <rect x="100.3" y="444.55" width="78.2" height="30.87" fill="url(#theater-shine)" />
          </g>
          <rect
            class="brass-400"
            x="113.9"
            y="430.95"
            width="51"
            height="5.1"
            rx="2.55"
            filter="url(#theater-glow)"
          />
        </g>

        <!-- Doors and box office -->
        <rect class="ink-850" x="207.4" y="434.35" width="265.2" height="153" />
        <g v-for="x in [217.6, 280.5, 343.4, 406.3]" :key="x">
          <rect :x="x" y="444.55" width="56.1" height="142.8" fill="url(#theater-door)" />
          <rect class="ink-800" :x="x + 27.2" y="444.55" width="2.55" height="142.8" />
        </g>
        <rect class="ink-600" x="302.6" y="507.45" width="74.8" height="79.9" rx="5.1" />
        <rect class="brass-300" x="312.8" y="517.65" width="54.4" height="34" rx="17" />
        <text class="theater__tickets ivory-100" x="340.7" y="574.4">Tickets</text>

        <!-- Marquee -->
        <path class="velvet-700" d="M59.5 264.35H620.5L646 281.35V342.55H34V281.35Z" />
        <path class="ink-950" d="M595 264.35H620.5L646 281.35V342.55H612V281.35Z" />
        <text
          class="theater__name ivory-100"
          x="340.25"
          y="324.65"
          filter="url(#theater-sign-glow)"
        >
          Last Frame Standing
        </text>
        <rect class="ivory-100" x="34" y="342.55" width="612" height="52.7" />
        <rect class="brass-500" x="34" y="342.55" width="612" height="4.25" />
        <text class="theater__board ink-800" x="340" y="378.85">
          Tonight · Keep one film from every year
        </text>
        <path class="ink-850" d="M34 395.25H646L629 413.95H51Z" />
        <circle
          v-for="x in [136, 238, 340, 442, 544]"
          :key="x"
          class="brass-300"
          :cx="x"
          cy="408"
          r="2.55"
          filter="url(#theater-glow)"
        />
      </svg>

      <svg v-for="(layer, i) in bulbs" :key="i" class="theater__bulbs" viewBox="0 0 680 612">
        <circle v-for="(bulb, j) in layer" :key="j" class="brass-300" v-bind="bulb" r="3.83" />
      </svg>
    </div>
  </div>
</template>

<style scoped>
.theater {
  /* As wide as Figma's facade, unless the screen is too small for it. */
  --width: max(
    min(100cqw, 680px, (100svh - var(--title-call) - var(--title-sky)) / 0.9),
    min(100cqw, 280px)
  );
  --beam: calc(var(--width) * 1.867);

  position: relative;
  display: flex;
  flex: 1;
  align-items: flex-end;
  justify-content: center;
  padding-top: var(--title-sky);
  overflow: hidden;
  background: linear-gradient(var(--lfs-color-ink-950), var(--lfs-color-ink-800) 70%, #3a1418);
}

.theater__stars {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  fill: var(--lfs-color-ivory-100);
  animation: twinkle 2s ease-in-out infinite alternate;
}

.theater__stars + .theater__stars {
  animation-delay: -2s;
}

/* A beam swings from its foot, behind the roof. */
.theater__beam {
  position: absolute;
  bottom: calc(var(--width) * 0.51);
  left: calc(50% - var(--beam) * 0.0893);
  width: calc(var(--beam) * 0.1786);
  height: calc(var(--beam) * 0.5);
  background: linear-gradient(
    to top,
    color-mix(in srgb, var(--lfs-color-brass-300) 42%, transparent),
    color-mix(in srgb, var(--lfs-color-brass-300) 12%, transparent) 55%,
    transparent
  );
  clip-path: polygon(0 0, 100% 0, 54% 100%, 46% 100%);
  transform-origin: 50% 100%;
  animation: sweep 6s ease-in-out infinite alternate;
}

.theater__beam--left {
  --from: -28deg;
  --to: 8deg;
  --still: -14deg;

  margin-left: calc(var(--width) * -0.295);
}

.theater__beam--middle {
  --from: 14deg;
  --to: -14deg;
  --still: 4deg;

  bottom: calc(var(--width) * 0.53);
}

.theater__beam--right {
  --still: 14deg;

  margin-left: calc(var(--width) * 0.295);
  animation: sweep-right 12s ease-in-out infinite;
}

/* Figma draws it on the facade. Here it runs the width of the screen. */
.theater__street {
  position: absolute;
  inset: auto 0 0;
  height: calc(var(--width) * 0.05);
  border-top: max(1.5px, var(--width) * 0.00375) solid var(--lfs-color-brass-700);
  background: var(--lfs-color-ink-800);
}

.theater__facade {
  position: relative;
  flex: none;
  width: var(--width);
  aspect-ratio: 680 / 612;
}

.theater__facade svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
}

.theater__trim {
  fill: none;
  stroke-width: 2.55;
}

.theater text {
  font-family: var(--lfs-font-display);
  text-anchor: middle;
  text-transform: uppercase;
}

.theater .theater__name {
  font-size: 51px;
  font-weight: 900;
  letter-spacing: 0.01em;
}

.theater .theater__board {
  font-size: 22.1px;
  font-weight: 700;
  letter-spacing: 0.01em;
}

.theater .theater__tickets {
  font-family: var(--lfs-font-body);
  font-size: 10.2px;
  font-weight: 600;
  letter-spacing: 0.14em;
}

.theater__bulbs {
  filter: drop-shadow(
    0 0 calc(var(--width) * 0.00875) color-mix(in srgb, var(--lfs-color-brass-300) 85%, transparent)
  );
  animation: chase 1.2s step-end infinite;
}

.theater__bulbs:nth-of-type(3) {
  animation-delay: -0.8s;
}

.theater__bulbs:nth-of-type(4) {
  animation-delay: -0.4s;
}

.title--still .theater * {
  animation-play-state: paused;
}

@keyframes twinkle {
  to {
    opacity: 0.35;
  }
}

@keyframes sweep {
  from {
    rotate: var(--from);
  }

  to {
    rotate: var(--to);
  }
}

@keyframes sweep-right {
  0%,
  100% {
    rotate: 10deg;
  }

  25% {
    rotate: -6deg;
  }

  75% {
    rotate: 26deg;
  }
}

@keyframes chase {
  0% {
    opacity: 1;
  }

  33.33%,
  100% {
    opacity: 0.3;
  }
}

/* The smaller sky of a phone gets fewer stars. */
@media (max-width: 899px) {
  .theater__stars circle:nth-child(n + 23) {
    display: none;
  }
}

@media (min-width: 900px) {
  .theater {
    --beam: calc(var(--width) * 1.647);
  }
}

@media (prefers-reduced-motion: reduce) {
  .theater__stars,
  .theater__beam,
  .theater__bulbs {
    animation: none;
  }

  .theater__beam {
    rotate: var(--still);
  }
}

.brass-300 {
  --paint: var(--lfs-color-brass-300);
}

.brass-400 {
  --paint: var(--lfs-color-brass-400);
}

.brass-500 {
  --paint: var(--lfs-color-brass-500);
}

.brass-600 {
  --paint: var(--lfs-color-brass-600);
}

.brass-700 {
  --paint: var(--lfs-color-brass-700);
}

.ink-600 {
  --paint: var(--lfs-color-ink-600);
}

.ink-700 {
  --paint: var(--lfs-color-ink-700);
}

.ink-800 {
  --paint: var(--lfs-color-ink-800);
}

.ink-850 {
  --paint: var(--lfs-color-ink-850);
}

.ink-900 {
  --paint: var(--lfs-color-ink-900);
}

.ink-950 {
  --paint: var(--lfs-color-ink-950);
}

.ivory-100 {
  --paint: var(--lfs-color-ivory-100);
}

.velvet-700 {
  --paint: var(--lfs-color-velvet-700);
}

.velvet-900 {
  --paint: var(--lfs-color-velvet-900);
}

.theater__facade [class*='-'] {
  fill: var(--paint);
  stop-color: var(--paint);
}

.theater__facade .theater__trim {
  fill: none;
  stroke: var(--paint);
}
</style>

# Performance

How fast the game loads and responds, measured on Dec 30, 2026 (SCRUM-75), what was slow, and what changed.

## How it was measured

- **Pages and play:** the production build, played by a script in Chromium with real posters, over a simulated connection. The phone is a Pixel 7 with its processor slowed 4 times on slow 4G (150 ms round trip, 1.6 Mbps), the same as Lighthouse's mobile test. Desktop is 1440 by 900 on a 10 Mbps line. Film lists came from a stand-in that answers in 60 ms. Each number is the middle of 3 to 5 runs.
- **Server:** Vercel's own timings for the live site.
- **Live site:** the same script on www.tylerparkerdev.com/last-frame-standing, before the fixes, with the browser's own slow 4G setting. It's the check that the simulation is close (see below).
- **Not measured:** a real phone, and the live site after the fixes. The simulation assumes the server is awake, so add the server times below for a first visit after a quiet spell.

## Before and after

| What the player waits for                             | Phone before | Phone after | Desktop before | Desktop after |
| ----------------------------------------------------- | ------------ | ----------- | -------------- | ------------- |
| Start page: main content shown (LCP, good is 2.5 s)   | 0.96 s       | 0.97 s      | 0.36 s         | 0.38 s        |
| Start page: buttons work                              | 2.15 s       | 1.81 s      | 0.52 s         | 0.47 s        |
| Play to all six posters shown                         | 2.50 s       | 0.59 s      | 0.47 s         | 0.12 s        |
| Skip to all six posters shown                         | 1.43 s       | 0.01 s      | 0.25 s         | 0.02 s        |
| Pick to the reveal's sharp poster                     | 1.00 s       | 0.97 s      | 0.18 s         | 0.13 s        |
| Response to a tap (longest, INP, good is 0.2 s)       | 0.07 s       | 0.06 s      | 0.03 s         | 0.04 s        |
| Layout shift on the start and pick screens (CLS, 0.1) | 0            | 0           | 0.009          | 0             |
| JavaScript for the first page, compressed             | 119 kB       | 92 kB       | 119 kB         | 92 kB         |

The reveal, decade final, gauntlet and tutorial ran at 60 frames a second before and after, on the slowed-down processor. Frames of the reveal and the tutorial, frozen at the same moments, are pixel for pixel the same.

### The live site before the fixes

| What the player waits for                           | Phone  | Desktop |
| --------------------------------------------------- | ------ | ------- |
| Start page: main content shown                      | 0.90 s | 0.59 s  |
| Start page: buttons work                            | 2.19 s | 0.82 s  |
| Play to all six posters shown                       | 2.22 s | 0.71 s  |
| Skip to all six posters shown                       | 1.50 s | 0.47 s  |
| Pick to the reveal's sharp poster                   | 1.15 s | 0.29 s  |
| Response to a tap                                   | 0.06 s | 0.03 s  |
| Server's first answer, awake                        | 0.31 s | 0.31 s  |
| Server's first answer, after a quiet spell (1 test) | 2.25 s | 2.25 s  |

## What was slow, by how much players notice

1. **Each year's posters started loading only when its screen opened.** Now `app/utils/load-ahead.ts` gets the next year's films and posters once the current year's posters are in. The start page does the same for the first year. A player who quits has downloaded one year they didn't see, about 200 kB on a phone.
2. **The first visit after a quiet spell.** Starting the server takes about 1 second, and waking the database another 0.7 seconds. The start page asked the database on every visit. Now `server/utils/tracks.ts` keeps the list of tracks in Vercel's cache, so the page no longer waits for the database. Starting the server still takes its second.
3. **Error reporting was a quarter of the first page's JavaScript.** Sentry now loads 10 seconds later, or at the first error (`app/plugins/report-errors.client.ts`).

## What's left

- Starting the server, about 1 second after a quiet spell. The start page can't be a plain file on the CDN, because its security policy has a one-time code in every response (`docs/security.md`).
- The reveal's sharp poster takes about a second on slow 4G. The small one shows until then, so it sharpens rather than pops in.

## The title screen (SCRUM-92)

Measured Dec 30, 2026 (Pacific), on the local test server with made-up films, on the same simulated phone, middle of 5 runs. The local server doesn't compress files, so compare the two columns with each other, not with the tables above.

| What the player waits for      | Title screen | Start sheet, opened directly |
| ------------------------------ | ------------ | ---------------------------- |
| Main content shown (LCP)       | 1.36 s       | 1.37 s                       |
| Buttons work                   | 2.50 s       | 2.49 s                       |
| Get your ticket to start sheet | 0.17 s       |                              |
| Layout shift                   | 0            | 0                            |

So the game opens as fast as before. The start sheet's code and genre tracks load while the title screen is up. The theater is drawn in code, with no image to download, and ran at 60 frames a second.

# Design tokens

The app's colors, spacing, corner radius, borders, type and shadows come from the Figma file "Last Frame Standing · Design System" (file key `Z8n8F0Echo57p52Zlpyfjn`). Figma is the source of truth. The code holds a copy, as CSS custom properties, so coded screens match the designs.

## Where things live

- `design/figma-tokens.json`: a snapshot of the Figma variables, text styles and effect styles, with the date it was read.
- `shared/utils/design-tokens.ts`: turns the snapshot into CSS.
- `app/assets/css/tokens.css`: the generated CSS. Don't edit it by hand.
- `app/assets/css/base.css`: global styles (page background, text, headings, links, focus ring) built only from tokens.
- `test/unit/design-tokens.test.ts`: fails in CI if `tokens.css` no longer matches the snapshot.
- `app/assets/css/fonts.css` and `public/fonts/`: the two fonts, served from the app itself, with each font's license (`OFL.txt`) beside it.

All three CSS files load on every page through `css` in `nuxt.config.ts`, which also preloads the two Latin font files.

## Fonts

Big Shoulders Display and Inter are both under the SIL Open Font License 1.1, which lets the app serve them as long as the license travels with the files. The files are the variable versions Google Fonts serves (weights 700 to 900 and 400 to 600, covering every Figma text style), saved on Dec 30, 2026, in Latin and Latin Extended parts. Visitors' browsers load them from this site, so nothing contacts Google.

## How names map to Figma

| Figma                                          | CSS                                                             | Example                                                         |
| ---------------------------------------------- | --------------------------------------------------------------- | --------------------------------------------------------------- |
| Primitives, such as `ink/900`                  | `--lfs-color-<name>`                                            | `--lfs-color-ink-900: #0e0b0a`                                  |
| Color, mode Theater, such as `color/bg/canvas` | `--lfs-color-<name>`, pointing at a primitive                   | `--lfs-color-bg-canvas: var(--lfs-color-ink-900)`               |
| Layout `space/*`, `radius/*`, `border/*`       | `--lfs-space-*`, `--lfs-radius-*`, `--lfs-border-*` in px       | `--lfs-space-4: 16px`                                           |
| Text style, such as `Display/Year XL`          | `--lfs-text-<style>-<property>` and a `.lfs-text-<style>` class | `--lfs-text-display-year-xl-font-size: 8.25rem`                 |
| Effect style, such as `Glow/Spotlight`         | `--lfs-shadow-<style>`                                          | `--lfs-shadow-glow-spotlight: 0 0 32px 0 rgb(200 161 90 / 35%)` |

Variable names come straight from each Figma variable's Web code syntax, so Figma's Dev Mode shows the same names you use in code. Text and effect styles have no code syntax in Figma, so their names are the style name in lower case with dashes.

Use the role tokens (`--lfs-color-bg-*`, `--lfs-color-text-*`, `--lfs-color-border-*` and so on) in components. Reach for a primitive only when no role fits, and then consider adding the role in Figma.

Text style properties are `font-family`, `font-size`, `font-weight`, `line-height`, `letter-spacing` and `text-transform`. A text style can be used whole with its class, or one property at a time with its variables, as `base.css` does for headings.

## Conversions

- Font sizes: Figma pixels divided by 16, in rem, so text follows the browser's font size setting. 132px is `8.25rem`.
- Line heights: Figma's percent as a plain number, rounded to two places. 94.99% is `0.95`.
- Letter spacing: Figma's percent of the font size, in em. 12% is `0.12em`.
- Text case: Upper becomes `text-transform: uppercase`.
- Space, radius and border widths stay in px, as in Figma.
- Shadows: Figma's blur is the CSS blur radius. Each shadow layer becomes one `box-shadow` value.
- The Color collection's only mode, Theater, is set on `:root`. It also answers to `data-theme="theater"`, ready for a second mode.

## How to update the tokens

1. Change the variable or style in Figma.
2. Refresh `design/figma-tokens.json`. Figma's variables API needs an Enterprise plan, so there is no script for this. Either ask Claude to re-read the file through the Figma connector, or copy the changed values from Figma by hand. Update `source.readOn`.
3. Run `npm run tokens`. It rewrites `app/assets/css/tokens.css` from the snapshot.
4. Run `npm test` and commit the snapshot and the CSS together.

A new Figma font family, or a weight outside the ranges above, also needs a font stack in `FONT_STACKS` in `shared/utils/design-tokens.ts`, its font files and license in `public/fonts/`, and `@font-face` rules in `app/assets/css/fonts.css`.

## Known gaps between Figma and code

- Text and effect styles aren't bound to variables in Figma, so their tokens are named from the style names.
- The Glow/Spotlight and Glow/Focus shadow colors are typed in Figma as plain colors. They equal brass/500 at 35%, and ink/900 under brass/300, but they won't follow a change to brass unless the styles change too.
- Figma names one font family per style. The fallback fonts are a code choice.
- The page's reading width (40rem) and the TMDB logo height (1.5rem, kept small for TMDB's terms) have no Figma tokens.

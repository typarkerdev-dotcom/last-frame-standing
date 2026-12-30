import { describe, expect, it } from 'vitest'
import snapshotJson from '../../design/figma-tokens.json'
import { buildTokensCss, slugify, type FigmaSnapshot } from '#shared/utils/design-tokens'

const snapshot = snapshotJson as FigmaSnapshot
const css = buildTokensCss(snapshot)

describe('design tokens', () => {
  // `npm run tokens` rewrites tokens.css from the Figma snapshot. In CI this
  // fails if someone edited tokens.css by hand or forgot to regenerate it.
  it('matches the generated tokens.css', async () => {
    await expect(css).toMatchFileSnapshot('../../app/assets/css/tokens.css')
  })

  it('defines every Figma variable under its Figma code syntax name', () => {
    for (const variable of snapshot.variables) {
      expect(css).toContain(`${variable.cssVar}: `)
    }
  })

  it('points Theater roles at their primitives', () => {
    expect(css).toContain('--lfs-color-bg-canvas: var(--lfs-color-ink-900);')
    expect(css).toContain('--lfs-color-text-primary: var(--lfs-color-ivory-200);')
  })

  it('turns Figma text styles into rem sizes, unitless line heights and em spacing', () => {
    expect(css).toContain('--lfs-text-display-year-xl-font-size: 8.25rem;')
    expect(css).toContain('--lfs-text-display-year-xl-line-height: 0.95;')
    expect(css).toContain('--lfs-text-label-marquee-letter-spacing: 0.12em;')
    expect(css).toContain('--lfs-text-heading-h1-text-transform: uppercase;')
  })

  it('turns Figma effect styles into box-shadows', () => {
    expect(css).toContain(
      '--lfs-shadow-glow-focus: 0 0 0 2px rgb(14 11 10 / 100%), 0 0 0 5px rgb(232 210 162 / 100%);',
    )
  })

  it('slugifies Figma style names', () => {
    expect(slugify('Display/Year XL')).toBe('display-year-xl')
    expect(slugify('Glow/Spotlight')).toBe('glow-spotlight')
  })
})

/**
 * Turns the Figma design-system snapshot (design/figma-tokens.json) into the
 * CSS custom properties in app/assets/css/tokens.css. See docs/design-tokens.md
 * for how the names map to Figma and how to refresh them.
 */

/** One Figma variable, as read from the "Last Frame Standing · Design System" file. */
export interface FigmaVariable {
  /** Figma collection: Primitives, Color or Layout. */
  collection: string
  /** Figma mode the value comes from, such as Value or Theater. */
  mode: string
  /** Figma variable name, such as ink/900 or color/bg/canvas. */
  name: string
  type: 'COLOR' | 'FLOAT'
  /** CSS name from the variable's Web code syntax in Figma. */
  cssVar: string
  /** A hex color for COLOR, or a number of pixels for FLOAT. */
  value?: string | number
  /** Name of the Figma variable this one points to, when it is an alias. */
  alias?: string
}

export interface FigmaTextStyle {
  /** Figma style name, such as Display/Year XL. */
  name: string
  fontFamily: string
  fontWeight: number
  /** Font size in pixels. */
  fontSize: number
  lineHeightPercent: number
  /** Letter spacing as a percent of the font size, as Figma shows it. */
  letterSpacingPercent: number
  textCase: 'ORIGINAL' | 'UPPER' | 'LOWER' | 'TITLE'
}

export interface FigmaShadow {
  x: number
  y: number
  blur: number
  spread: number
  /** r, g and b from 0 to 255, a from 0 to 1. */
  color: { r: number; g: number; b: number; a: number }
}

export interface FigmaEffectStyle {
  name: string
  shadows: FigmaShadow[]
}

export interface FigmaSnapshot {
  source: { file: string; fileId: string; readOn: string }
  variables: FigmaVariable[]
  textStyles: FigmaTextStyle[]
  effectStyles: FigmaEffectStyle[]
}

/**
 * Code-side font stacks for each Figma font family. Figma names one family per
 * style; the fallbacks are ours, for while the web font loads.
 */
export const FONT_STACKS: Record<string, { token: string; stack: string }> = {
  'Big Shoulders Display': {
    token: '--lfs-font-display',
    stack: "'Big Shoulders Display', 'Arial Narrow', Impact, sans-serif",
  },
  Inter: {
    token: '--lfs-font-body',
    stack: "Inter, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  },
}

const TEXT_TRANSFORM: Record<FigmaTextStyle['textCase'], string> = {
  ORIGINAL: 'none',
  UPPER: 'uppercase',
  LOWER: 'lowercase',
  TITLE: 'capitalize',
}

/** Rounds away float noise from Figma, such as 94.9999988 to 95. */
function round(value: number, places = 4): number {
  const factor = 10 ** places
  return Math.round(value * factor) / factor
}

/** Turns a Figma style name into a CSS-safe slug: "Display/Year XL" to "display-year-xl". */
export function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function px(value: number): string {
  return value === 0 ? '0' : `${round(value)}px`
}

function rem(pixels: number): string {
  return `${round(pixels / 16)}rem`
}

function cssVarFor(variables: FigmaVariable[], figmaName: string): string {
  const target = variables.find((variable) => variable.name === figmaName)
  if (!target) throw new Error(`Figma alias points to a missing variable: ${figmaName}`)
  return target.cssVar
}

function variableValue(variable: FigmaVariable, all: FigmaVariable[]): string {
  if (variable.alias) return `var(${cssVarFor(all, variable.alias)})`
  if (variable.type === 'COLOR') return String(variable.value)
  return px(Number(variable.value))
}

function shadowValue(shadows: FigmaShadow[]): string {
  return shadows
    .map(({ x, y, blur, spread, color }) => {
      const alpha = `${round(color.a * 100, 2)}%`
      return `${px(x)} ${px(y)} ${px(blur)} ${px(spread)} rgb(${color.r} ${color.g} ${color.b} / ${alpha})`
    })
    .join(', ')
}

function block(selector: string, lines: string[]): string {
  return `${selector} {\n${lines.map((line) => `  ${line}`).join('\n')}\n}\n`
}

function declarations(variables: FigmaVariable[], all: FigmaVariable[]): string[] {
  return variables.map((variable) => `${variable.cssVar}: ${variableValue(variable, all)};`)
}

function textStyleLines(style: FigmaTextStyle): string[] {
  const slug = slugify(style.name)
  const font = FONT_STACKS[style.fontFamily]
  if (!font) throw new Error(`No font stack for Figma font family: ${style.fontFamily}`)
  const letterSpacing = round(style.letterSpacingPercent / 100)
  return [
    `--lfs-text-${slug}-font-family: var(${font.token});`,
    `--lfs-text-${slug}-font-size: ${rem(style.fontSize)};`,
    `--lfs-text-${slug}-font-weight: ${style.fontWeight};`,
    `--lfs-text-${slug}-line-height: ${round(style.lineHeightPercent / 100, 2)};`,
    `--lfs-text-${slug}-letter-spacing: ${letterSpacing === 0 ? '0' : `${letterSpacing}em`};`,
    `--lfs-text-${slug}-text-transform: ${TEXT_TRANSFORM[style.textCase]};`,
  ]
}

function textStyleClass(style: FigmaTextStyle): string {
  const slug = slugify(style.name)
  const props = [
    'font-family',
    'font-size',
    'font-weight',
    'line-height',
    'letter-spacing',
    'text-transform',
  ]
  return block(
    `.lfs-text-${slug}`,
    props.map((prop) => `${prop}: var(--lfs-text-${slug}-${prop});`),
  )
}

/** Builds the full tokens.css text from a Figma snapshot. */
export function buildTokensCss(snapshot: FigmaSnapshot): string {
  const { variables } = snapshot
  const inCollection = (name: string) =>
    variables.filter((variable) => variable.collection === name)

  const families = [...new Set(snapshot.textStyles.map((style) => style.fontFamily))]
  const fontLines = families.map((family) => {
    const font = FONT_STACKS[family]
    if (!font) throw new Error(`No font stack for Figma font family: ${family}`)
    return `${font.token}: ${font.stack};`
  })

  const parts = [
    [
      '/*',
      ' * GENERATED FILE. Do not edit by hand.',
      ` * Source: Figma "${snapshot.source.file}" (file key ${snapshot.source.fileId}),`,
      ` * read on ${snapshot.source.readOn}, saved in design/figma-tokens.json.`,
      ' * To change a token, change it in Figma, refresh the snapshot, then run',
      ' * `npm run tokens`. See docs/design-tokens.md.',
      ' */',
      '',
    ].join('\n'),
    '/* Figma collection: Primitives (mode: Value) */',
    block(':root', declarations(inCollection('Primitives'), variables)),
    '/* Figma collection: Color (mode: Theater). Theater is the only mode, so it is the default. */',
    block(":root,\n[data-theme='theater']", declarations(inCollection('Color'), variables)),
    '/* Figma collection: Layout (mode: Value). Figma pixels, kept as px. */',
    block(':root', declarations(inCollection('Layout'), variables)),
    '/* Figma text styles. Font sizes are Figma pixels divided by 16, in rem. */',
    block(':root', [...fontLines, ...snapshot.textStyles.flatMap(textStyleLines)]),
    '/* Figma effect styles, as box-shadow values. */',
    block(
      ':root',
      snapshot.effectStyles.map(
        (style) => `--lfs-shadow-${slugify(style.name)}: ${shadowValue(style.shadows)};`,
      ),
    ),
    '/* One class per Figma text style, for markup that wants the whole style at once. */',
    snapshot.textStyles.map(textStyleClass).join('\n'),
  ]

  return parts.join('\n')
}

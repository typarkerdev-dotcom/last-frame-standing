/** One person's part in a film. Someone with two roles is listed twice. */
export interface Credit {
  role: 'director' | 'writer' | 'cinematographer' | 'composer' | 'editor' | 'cast'
  name: string
}

export interface CreditLine {
  label: string
  names: string[]
}

/** The film card's lines, in order: the role, then its label for one person and for several. */
const LINES: [Credit['role'], one: string, several: string][] = [
  ['director', 'Director', 'Directors'],
  ['writer', 'Writer', 'Writers'],
  ['cinematographer', 'Cinematographer', 'Cinematographers'],
  ['composer', 'Composer', 'Composers'],
  ['cast', 'Cast', 'Cast'],
]

/** How many of the ten stored actors the card names. */
const CAST_SHOWN = 6

/** What the film card lists, from credits in billing order. A role with nobody has no line. */
export function creditLines(credits: Credit[]): CreditLine[] {
  return LINES.flatMap(([role, one, several]) => {
    const all = credits.filter((credit) => credit.role === role).map(({ name }) => name)
    const names = role === 'cast' ? all.slice(0, CAST_SHOWN) : all
    return names.length > 0 ? [{ label: names.length === 1 ? one : several, names }] : []
  })
}

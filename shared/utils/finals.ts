// The rules after the last year: a winner for each decade, then the gauntlet, a
// random head-to-head bracket of every film kept, until one is left. Only the
// player's choices and the draw are stored. Everything else is worked out from
// them, so Undo just drops the last choice.
import { shuffle, undoableYear, undoYear, type Film, type Run } from './run.ts'

/** What a run stores once its years are done. Films are stored by id. */
export interface Finals {
  /** The winner of each decade final played so far, in order. */
  decadeWinners: number[]
  /** Every keeper in bracket order, or null until the gauntlet starts. */
  draw: number[] | null
  /** The winner of each match played so far, in order. Byes aren't matches. */
  matchWinners: number[]
}

export interface Decade {
  /** The first year, such as 1980. */
  decade: number
  keepers: Film[]
}

export interface Match {
  /** The two films, once both are known. A bye has one. */
  films: Film[]
  winner: Film | null
  bye: boolean
}

export interface Round {
  /** "Round 1", "Quarterfinals", "Semifinals" or "Final". */
  name: string
  /** Every pairing in bracket order, byes included. */
  matches: Match[]
}

/** Where the finals stand, with what that screen needs. */
export type FinalsStage =
  | { name: 'nothing-kept' }
  | { name: 'decade-final'; decade: Decade; number: number; count: number }
  | { name: 'decade-winners' }
  | {
      name: 'match'
      films: [Film, Film]
      /** All counted from 1. Byes aren't counted. */
      round: number
      roundCount: number
      match: number
      matchCount: number
      /** Matches played in the whole gauntlet, and how many there are. */
      played: number
      total: number
    }
  | { name: 'champion'; champion: Film }

const NOT_STARTED: Finals = { decadeWinners: [], draw: null, matchWinners: [] }

const finalsOf = (run: Run): Finals => run.finals ?? NOT_STARTED

const decadeOf = (year: number) => Math.floor(year / 10) * 10

/** Every decade the run covers, oldest first, with the films kept from it. */
export function decadesOf(run: Run): Decade[] {
  return [...new Set(run.years.map(decadeOf))].map((decade) => ({
    decade,
    keepers: run.keepers.filter((film) => decadeOf(film.year) === decade),
  }))
}

/** Every year of the run by decade, oldest first, with the film kept, or null if it was skipped. */
export function yearsByDecade(
  run: Run,
): { decade: number; years: { year: number; film: Film | null }[] }[] {
  const kept = new Map(run.keepers.map((film) => [film.year, film]))
  return decadesOf(run).map(({ decade }) => ({
    decade,
    years: run.years
      .filter((year) => decadeOf(year) === decade)
      .map((year) => ({ year, film: kept.get(year) ?? null })),
  }))
}

/** A decade with one keeper is won without a pick, so only these get a screen. */
const contestedDecades = (run: Run) => decadesOf(run).filter((d) => d.keepers.length > 1)

/** The winner of each decade that has one so far, oldest first. */
export function decadeWinners(run: Run): { decade: number; film: Film }[] {
  const picked = finalsOf(run).decadeWinners
  return decadesOf(run).flatMap(({ decade, keepers }) => {
    const film = keepers.length === 1 ? keepers[0] : keepers.find((f) => picked.includes(f.id))
    return film ? [{ decade, film }] : []
  })
}

/**
 * The whole bracket as played so far. When the films don't fill it, byes in round
 * 1 do, spread out evenly. The draw is random, so who gets one is too.
 */
export function bracketOf(run: Run): Round[] {
  const { draw, matchWinners } = finalsOf(run)
  if (!draw || draw.length < 2) return []
  const byId = new Map(run.keepers.map((film) => [film.id, film]))
  const films = draw.map((id) => byId.get(id)!)
  const roundCount = Math.ceil(Math.log2(films.length))
  const results = [...matchWinners]

  const play = (pair: (Film | null)[]): Match => {
    const known = pair.filter((film) => film !== null)
    const winner = known.length === 2 ? byId.get(results.shift() ?? NaN) : undefined
    return { films: known, winner: winner ?? null, bye: false }
  }

  const slots = 2 ** (roundCount - 1)
  const byes = slots * 2 - films.length
  let next = 0
  let matches = Array.from({ length: slots }, (_, i): Match => {
    const isBye = Math.floor(((i + 1) * byes) / slots) > Math.floor((i * byes) / slots)
    if (!isBye) return play([films[next++]!, films[next++]!])
    const film = films[next++]!
    return { films: [film], winner: film, bye: true }
  })

  const rounds: Round[] = []
  for (let round = 1; round <= roundCount; round++) {
    rounds.push({ name: roundName(round, roundCount), matches })
    const before = matches
    matches = Array.from({ length: before.length / 2 }, (_, i) =>
      play([before[i * 2]!.winner, before[i * 2 + 1]!.winner]),
    )
  }
  return rounds
}

function roundName(round: number, roundCount: number): string {
  return ['Final', 'Semifinals', 'Quarterfinals'][roundCount - round] ?? `Round ${round}`
}

/** What to show now, for a run whose years are done. */
export function finalsStage(run: Run): FinalsStage {
  const { decadeWinners: picked, draw, matchWinners } = finalsOf(run)
  if (run.keepers.length === 0) return { name: 'nothing-kept' }

  const contested = contestedDecades(run)
  const decade = contested[picked.length]
  if (decade) {
    return { name: 'decade-final', decade, number: picked.length + 1, count: contested.length }
  }
  if (!draw) return { name: 'decade-winners' }

  const rounds = bracketOf(run)
  for (const [i, { matches }] of rounds.entries()) {
    const played = matches.filter((match) => !match.bye)
    const at = played.findIndex((match) => !match.winner)
    if (at < 0) continue
    return {
      name: 'match',
      films: played[at]!.films as [Film, Film],
      round: i + 1,
      roundCount: rounds.length,
      match: at + 1,
      matchCount: played.length,
      played: matchWinners.length,
      total: draw.length - 1,
    }
  }
  // With one keeper there are no matches, so it wins outright.
  return { name: 'champion', champion: rounds.at(-1)?.matches[0]!.winner ?? run.keepers[0]! }
}

/** Picks a film on a decade final or a head-to-head. The last match crowns it. */
export function pickInFinals(run: Run, film: Film): Run {
  const stage = finalsStage(run)
  const finals = finalsOf(run)
  const choices =
    stage.name === 'decade-final' ? stage.decade.keepers : stage.name === 'match' ? stage.films : []
  if (!choices.some((choice) => choice.id === film.id)) {
    throw new RangeError(`${film.title} isn't one of the films to pick from`)
  }
  return {
    ...run,
    finals:
      stage.name === 'match'
        ? { ...finals, matchWinners: [...finals.matchWinners, film.id] }
        : { ...finals, decadeWinners: [...finals.decadeWinners, film.id] },
  }
}

/** Draws every keeper into the bracket in random order. */
export function startGauntlet(run: Run, random?: () => number): Run {
  if (finalsStage(run).name !== 'decade-winners') return run
  const draw = shuffle(
    run.keepers.map((film) => film.id),
    random,
  )
  return { ...run, finals: { ...finalsOf(run), draw } }
}

/**
 * The run without its last pick (or skipped year), or null when there's none to take back. The draw
 * stays once it's made, so nobody can redraw for an easier bracket.
 */
export function undoInFinals(run: Run): Run | null {
  const finals = finalsOf(run)
  if (finals.matchWinners.length > 0) {
    return { ...run, finals: { ...finals, matchWinners: finals.matchWinners.slice(0, -1) } }
  }
  if (finals.draw) return null
  if (finals.decadeWinners.length > 0) {
    return { ...run, finals: { ...finals, decadeWinners: finals.decadeWinners.slice(0, -1) } }
  }
  return undoableYear(run) && undoYear(run)
}

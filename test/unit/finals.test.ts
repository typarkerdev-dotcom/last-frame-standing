import { describe, expect, it } from 'vitest'
import {
  bracketOf,
  decadesOf,
  decadeWinners,
  finalsStage,
  pickInFinals,
  startGauntlet,
  undoInFinals,
  yearsByDecade,
} from '../../shared/utils/finals'
import {
  createRun,
  keepFilm,
  leaveReveal,
  skipYear,
  type Film,
  type Run,
} from '../../shared/utils/run'
import { loadRun, saveRun } from '../../shared/utils/saved-run'
import { yearRange } from '../../shared/utils/years'

const film = (year: number): Film => ({
  id: year * 10,
  title: `Film ${year}`,
  year,
  director: null,
  posterPath: null,
  budgetUsd: null,
})

/** A run with its years done, that kept a film in each of `kept` and skipped the rest. */
function finishedRun(start: number, end: number, kept: number[] = yearRange(start, end)): Run {
  let run = createRun({ slug: 'all', name: 'All', years: yearRange(start, end) }, start)
  for (const year of run.years) {
    run = kept.includes(year) ? leaveReveal(keepFilm(run, film(year))) : skipYear(run)
  }
  return run
}

/** The film picked on each screen is the first one, unless `choose` says otherwise. */
function pickNext(run: Run, choose = (films: Film[]) => films[0]!): Run {
  const stage = finalsStage(run)
  if (stage.name === 'decade-final') return pickInFinals(run, choose(stage.decade.keepers))
  if (stage.name === 'match') return pickInFinals(run, choose(stage.films))
  throw new Error(`Nothing to pick on ${stage.name}`)
}

function toGauntlet(run: Run): Run {
  while (finalsStage(run).name === 'decade-final') run = pickNext(run)
  return startGauntlet(run)
}

/** Keeps the first `count` years from 1980. */
const gauntletOf = (count: number) =>
  toGauntlet(finishedRun(1980, 2045, yearRange(1980, 1979 + count)))

describe('decade finals', () => {
  it('groups keepers by decade, with the empty decades', () => {
    const run = finishedRun(1998, 2021, [1998, 1999, 2010])
    expect(decadesOf(run).map((d) => [d.decade, d.keepers.map((f) => f.year)])).toEqual([
      [1990, [1998, 1999]],
      [2000, []],
      [2010, [2010]],
      [2020, []],
    ])
  })

  it('asks only about decades with more than one keeper', () => {
    let run = finishedRun(1988, 2012, [1988, 1995, 1996, 2011, 2012])
    expect(finalsStage(run)).toMatchObject({ decade: { decade: 1990 }, number: 1, count: 2 })
    run = pickInFinals(run, film(1996))
    expect(finalsStage(run)).toMatchObject({ decade: { decade: 2010 }, number: 2, count: 2 })
    run = pickInFinals(run, film(2011))
    expect(finalsStage(run)).toEqual({ name: 'decade-winners' })
    expect(decadeWinners(run).map((w) => [w.decade, w.film.year])).toEqual([
      [1980, 1988],
      [1990, 1996],
      [2010, 2011],
    ])
  })

  it('refuses a film that is not on the screen', () => {
    const run = finishedRun(1988, 1993)
    expect(() => pickInFinals(run, film(1992))).toThrow(RangeError)
  })

  it('has nothing to play when every year was skipped', () => {
    expect(finalsStage(finishedRun(1990, 1995, []))).toEqual({ name: 'nothing-kept' })
  })
})

describe('the gauntlet draw', () => {
  it('has every keeper exactly once, in the random order it is given', () => {
    const before = finishedRun(1990, 1993)
    const run = startGauntlet(pickNext(before), () => 0)
    expect(run.finals!.draw).toEqual([19910, 19920, 19930, 19900])
  })

  it('comes out in a different order from one run to the next', () => {
    // 20 films have so many orders that two runs never share one by chance.
    const orders = [gauntletOf(20), gauntletOf(20)].map((run) => run.finals!.draw!)
    expect(orders[0]).not.toEqual(orders[1])
    expect([...orders[0]!].sort()).toEqual([...orders[1]!].sort())
  })

  it('happens once', () => {
    const run = gauntletOf(8)
    expect(startGauntlet(run)).toBe(run)
  })

  it('waits for the decade winners', () => {
    const run = finishedRun(1990, 1993)
    expect(startGauntlet(run)).toBe(run)
  })

  it.each([
    [2, 0, 1],
    [3, 1, 2],
    [5, 3, 3],
    [8, 0, 3],
    [16, 0, 4],
    [26, 6, 5],
    [32, 0, 5],
    [33, 31, 6],
    [46, 18, 6],
  ])('%i keepers get %i byes, all in round 1 of %i', (count, byes, roundCount) => {
    const run = gauntletOf(count)
    const rounds = bracketOf(run)
    expect(rounds).toHaveLength(roundCount)
    expect(rounds[0]!.matches.filter((m) => m.bye)).toHaveLength(byes)
    expect(rounds.slice(1).flatMap((r) => r.matches.filter((m) => m.bye))).toEqual([])
    const drawn = rounds[0]!.matches.flatMap((m) => m.films.map((f) => f.year))
    expect(drawn.sort()).toEqual(yearRange(1980, 1979 + count))
  })

  it('names the last three rounds', () => {
    expect(bracketOf(gauntletOf(26)).map((r) => r.name)).toEqual([
      'Round 1',
      'Round 2',
      'Quarterfinals',
      'Semifinals',
      'Final',
    ])
    expect(bracketOf(gauntletOf(2)).map((r) => r.name)).toEqual(['Final'])
  })
})

describe('playing the gauntlet', () => {
  it.each([2, 3, 7, 26, 33, 46])('takes one match fewer than %i keepers', (count) => {
    let run = gauntletOf(count)
    let matches = 0
    const lost = new Set<number>()
    while (finalsStage(run).name === 'match') {
      const stage = finalsStage(run)
      if (stage.name !== 'match') break
      expect(stage).toMatchObject({ played: matches, total: count - 1 })
      for (const f of stage.films) expect(lost).not.toContain(f.id)
      lost.add(stage.films[0].id)
      run = pickNext(run, (films) => films[1]!)
      matches++
    }
    expect(matches).toBe(count - 1)
    const stage = finalsStage(run)
    expect(stage.name).toBe('champion')
    if (stage.name === 'champion') expect(lost).not.toContain(stage.champion.id)
  })

  it('counts matches in a round without the byes', () => {
    let run = gauntletOf(26)
    expect(finalsStage(run)).toMatchObject({ round: 1, roundCount: 5, match: 1, matchCount: 10 })
    for (let i = 0; i < 10; i++) run = pickNext(run)
    expect(finalsStage(run)).toMatchObject({ round: 2, match: 1, matchCount: 8 })
  })

  it('sends two keepers straight to the final', () => {
    expect(finalsStage(gauntletOf(2))).toMatchObject({ round: 1, roundCount: 1, total: 1 })
  })

  it('still knows which decade the crowned film won', () => {
    // Every pick is the oldest film on the screen, so 1980 wins its decade and the final.
    const oldest = (films: Film[]) => films.toSorted((a, b) => a.year - b.year)[0]!
    let run = finishedRun(1980, 1995)
    while (finalsStage(run).name === 'decade-final') run = pickNext(run, oldest)
    run = startGauntlet(run)
    while (finalsStage(run).name === 'match') run = pickNext(run, oldest)
    expect(finalsStage(run)).toEqual({ name: 'champion', champion: film(1980) })
    expect(decadeWinners(run)).toContainEqual({ decade: 1980, film: film(1980) })
  })

  it('crowns the film picked in the final', () => {
    const run = pickInFinals(gauntletOf(2), film(1981))
    expect(finalsStage(run)).toEqual({ name: 'champion', champion: film(1981) })
    expect(bracketOf(run)[0]!.matches[0]!.winner).toEqual(film(1981))
  })

  it('crowns an only keeper with no match', () => {
    const run = finishedRun(1990, 1995, [1994])
    expect(finalsStage(run)).toEqual({ name: 'decade-winners' })
    expect(finalsStage(startGauntlet(run))).toEqual({ name: 'champion', champion: film(1994) })
    expect(bracketOf(startGauntlet(run))).toEqual([])
  })
})

describe('undo in the finals', () => {
  it('goes back one pick at a time, but keeps the draw', () => {
    const years = finishedRun(1980, 1983)
    const decade = pickNext(years)
    const drawn = startGauntlet(decade)
    const one = pickNext(drawn)
    const two = pickNext(one)
    expect(undoInFinals(pickNext(two))).toEqual(two)
    expect(undoInFinals(one)).toEqual(drawn)
    expect(undoInFinals(drawn)).toBeNull()
    expect(finalsStage(undoInFinals(decade)!)).toEqual(finalsStage(years))
  })

  it('goes back to the last year before the first decade final', () => {
    expect(undoInFinals(finishedRun(1980, 1983))).toMatchObject({ step: 'pick', yearIndex: 3 })
    // The last year was skipped, so there's no film to take back.
    const skippedLast = finishedRun(1980, 1983, [1980, 1981])
    expect(undoInFinals(skippedLast)).toMatchObject({
      step: 'pick',
      yearIndex: 3,
      keepers: skippedLast.keepers,
    })
  })
})

describe('a refresh', () => {
  it('keeps the draw, the results and the current match', () => {
    const run = pickNext(pickNext(gauntletOf(26)))
    expect(loadRun(saveRun(run))).toEqual(run)
  })

  it('moves on from a reveal', () => {
    const run = createRun({ slug: 'all', name: 'All', years: [1990, 1991] }, 1990)
    const kept = keepFilm(run, film(1990))
    expect(loadRun(saveRun(kept))).toEqual(leaveReveal(kept))
  })

  it('ignores what it cannot read', () => {
    expect(loadRun(null)).toBeNull()
    expect(loadRun('not json')).toBeNull()
    expect(loadRun('{"version":0,"run":{}}')).toBeNull()
  })
})

describe('the years of a finished run', () => {
  it('lists every year in order by decade, with null for a skipped one', () => {
    const run = finishedRun(1998, 2011, [1998, 2000, 2011])
    const listed = yearsByDecade(run).map(({ decade, years }) => [
      decade,
      years.map(({ year, film }) => [year, film?.title ?? null]),
    ])
    expect(listed[0]).toEqual([
      1990,
      [
        [1998, 'Film 1998'],
        [1999, null],
      ],
    ])
    expect(listed.map(([decade]) => decade)).toEqual([1990, 2000, 2010])
    expect(yearsByDecade(run).flatMap(({ years }) => years.map(({ year }) => year))).toEqual(
      run.years,
    )
  })

  it("leaves out years the track doesn't have", () => {
    const run = createRun({ slug: 'horror', name: 'Horror', years: [1981, 1984] }, 1981)
    expect(yearsByDecade(run)).toEqual([
      {
        decade: 1980,
        years: [
          { year: 1981, film: null },
          { year: 1984, film: null },
        ],
      },
    ])
  })
})

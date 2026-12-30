import { expect, it } from 'vitest'
import { finalsStage, pickInFinals, startGauntlet } from '../../shared/utils/finals'
import { placeOf } from '../../shared/utils/place'
import { createRun, keepFilm, leaveReveal, skipYear, type Run } from '../../shared/utils/run'

const years = [1998, 1999, 2000, 2001]
const start = createRun({ slug: 'horror', name: 'Horror', years }, 1998)

function keepNext(run: Run): Run {
  const year = run.years[run.yearIndex]!
  const film = {
    id: year,
    title: `${year}`,
    year,
    director: null,
    posterPath: null,
    budgetUsd: null,
  }
  return leaveReveal(keepFilm(run, film))
}

it('counts the years, then the decade finals', () => {
  expect(placeOf(start)).toEqual({ status: 'Year 1 of 4', progress: 0.25 })
  expect(placeOf(skipYear(start))).toEqual({ status: 'Year 2 of 4', progress: 0.5 })
  const done = years.reduce(keepNext, start)
  expect(placeOf(done)).toEqual({ status: 'Decade final 1 of 2', progress: 0.5 })
})

it('names the gauntlet round, then says when it is over', () => {
  let run = years.reduce(keepNext, start)
  const pickFirst = () => {
    const stage = finalsStage(run)
    if (stage.name === 'decade-final') run = pickInFinals(run, stage.decade.keepers[0]!)
    if (stage.name === 'match') run = pickInFinals(run, stage.films[0])
  }
  pickFirst()
  pickFirst()
  expect(placeOf(run)).toEqual({ status: 'Decade winners', progress: 1 })
  run = startGauntlet(run)
  expect(placeOf(run)).toEqual({ status: 'Gauntlet · Round 1 of 2', progress: 1 / 3 })
  pickFirst()
  pickFirst()
  expect(placeOf(run)).toEqual({ status: 'Gauntlet · The final', progress: 1 })
  pickFirst()
  expect(placeOf(run)).toEqual({ status: 'Gauntlet complete', progress: 1 })
})

it('says a run with no keepers is finished', () => {
  const run = years.reduce((from) => skipYear(from), start)
  expect(placeOf(run)).toEqual({ status: 'Run finished', progress: 1 })
})

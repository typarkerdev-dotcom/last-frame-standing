import { describe, expect, it } from 'vitest'
import { pickInFinals, startGauntlet, undoInFinals } from '../../shared/utils/finals'
import {
  createRun,
  keepFilm,
  leaveReveal,
  skipYear,
  undoYear,
  type Film,
} from '../../shared/utils/run'
import { loadRun, saveRun } from '../../shared/utils/saved-run'
import { markCounted, MAX_COUNTS, newlyReached, parseCounts } from '../../shared/utils/signals'

const film = (year: number): Film => ({
  id: year,
  title: `Film ${year}`,
  year,
  director: null,
  posterPath: null,
  budgetUsd: null,
})
const fresh = createRun({ slug: 'horror', name: 'Horror', years: [1998, 1999] }, 1998)
const started = markCounted(fresh, ['run-started'])
const midway = leaveReveal(keepFilm(started, film(1998)))
const lastReveal = keepFilm(midway, film(1999))
const finished = leaveReveal(lastReveal)
const decided = pickInFinals(finished, film(1999))
const gauntlet = startGauntlet(decided)
const crowned = pickInFinals(gauntlet, film(1998))

describe('newlyReached', () => {
  it.each([
    ['before the last year', midway, []],
    ['at the reveal of the last film', lastReveal, ['run-finished']],
    ['at the first decade final', finished, ['run-finished']],
    ['at the decade winners', decided, ['run-finished', 'decade-finals-finished']],
    ['in the gauntlet', gauntlet, ['run-finished', 'decade-finals-finished', 'gauntlet-started']],
    [
      'once a film is crowned',
      crowned,
      ['run-finished', 'decade-finals-finished', 'gauntlet-started', 'gauntlet-completed'],
    ],
    ['with nothing kept', skipYear(skipYear(started)), ['run-finished']],
  ])('%s', (_, run, reached) => {
    expect(newlyReached(run)).toEqual(reached)
  })

  it('counts a run with one keeper through to its crown', () => {
    expect(newlyReached(startGauntlet(skipYear(midway)))).toContain('gauntlet-completed')
  })

  it('counts nothing twice after an Undo or a refresh', () => {
    const counted = markCounted(crowned, newlyReached(crowned))
    expect(newlyReached(counted)).toEqual([])
    expect(newlyReached(pickInFinals(undoInFinals(counted)!, film(1998)))).toEqual([])
    expect(newlyReached(loadRun(saveRun(counted))!)).toEqual([])

    const done = markCounted(finished, ['run-finished'])
    expect(newlyReached(skipYear(undoYear(done)))).not.toContain('run-finished')
  })

  it('leaves out a run that was never counted as started', () => {
    expect(newlyReached(skipYear(skipYear(fresh)))).toEqual([])
  })
})

describe('parseCounts', () => {
  const skip = { signal: 'year-skipped', track: 'horror', year: 1998 }

  it('keeps only what each signal needs', () => {
    const counts = [{ signal: 'run-started', track: 'horror', player: 'Sam' }, skip]
    expect(parseCounts({ counts })).toEqual([{ signal: 'run-started' }, skip])
  })

  it.each([
    ['nothing', null],
    ['no counts', { counts: [] }],
    ['too many', { counts: Array(MAX_COUNTS + 1).fill(skip) }],
    ['an unknown signal', { counts: [{ signal: 'toString' }] }],
    ['a count that is not an object', { counts: ['run-started'] }],
    ['a skip without a year', { counts: [{ signal: 'year-skipped', track: 'horror' }] }],
    ['a skip with an odd year', { counts: [{ ...skip, year: '1998' }] }],
    ['a skip with an odd track', { counts: [{ ...skip, track: 1 }] }],
  ])('refuses %s', (_, body) => {
    expect(parseCounts(body)).toBeNull()
  })
})

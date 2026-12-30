import { describe, expect, it } from 'vitest'
import { pickInFinals, startGauntlet } from '../../shared/utils/finals'
import {
  createRun,
  dropYear,
  keepFilm,
  leaveReveal,
  skipYear,
  type Film,
  type Run,
  type Track,
} from '../../shared/utils/run'
import { canContinue, loadRun, saveRun } from '../../shared/utils/saved-run'

const track: Track = { slug: 'horror', name: 'Horror', years: [1998, 1999, 2000, 2001] }
const film = (year: number): Film => ({
  id: year * 10,
  title: `Film ${year}`,
  year,
  director: null,
  posterPath: null,
  budgetUsd: null,
})
const keep = (run: Run, year: number) => leaveReveal(keepFilm(run, film(year)))

const fresh = createRun(track, 1998)
const midway = skipYear(keep(fresh, 1998))
/** Every year done, with the 1990s decided by hand and 2000 the only keeper of its decade. */
const finished = skipYear(keep(keep(keep(fresh, 1998), 1999), 2000))
const gauntlet = startGauntlet(pickInFinals(finished, film(1999)), () => 0)
const firstMatch = pickInFinals(gauntlet, gauntletFilms(gauntlet)[0]!)

function gauntletFilms(run: Run): Film[] {
  // Three films: the first pair without a bye plays first.
  const byId = new Map(run.keepers.map((f) => [f.id, f]))
  return run.finals!.draw!.slice(0, 2).map((id) => byId.get(id)!)
}

describe('loadRun', () => {
  it.each([
    ['at the start', fresh],
    ['midway', midway],
    ['with its years done', finished],
    ['in the gauntlet', gauntlet],
    ['after a match', firstMatch],
    ['with a year dropped', dropYear(midway)],
  ])('brings back a run %s', (_, run) => {
    expect(loadRun(saveRun(run))).toEqual(run)
  })

  it('moves past a reveal, which needs the poster just tapped', () => {
    expect(loadRun(saveRun(keepFilm(fresh, film(1998))))).toEqual(keep(fresh, 1998))
  })

  it('has nothing to bring back without a saved run', () => {
    expect(loadRun(null)).toBeNull()
  })

  it.each([
    ['cut short', saveRun(midway).slice(0, -10)],
    ['not an object', 'null'],
    ['from another version', saveRun(midway).replace('"version":', '"version":9')],
    ['missing its run', saveRun(midway).replace('"run"', '"old"')],
  ])('refuses a save that is %s', (_, saved) => {
    expect(loadRun(saved)).toBeNull()
  })

  const edited = (from: Run, change: object) => ({ ...from, ...change }) as Run
  it.each<[string, Run]>([
    ['no start time', edited(midway, { startedAt: undefined })],
    ['no track', edited(midway, { track: undefined })],
    ['no years', edited(midway, { years: [] })],
    ['years out of order', edited(midway, { years: [1999, 1998, 2000, 2001] })],
    ['a place past the last year', edited(midway, { yearIndex: 4 })],
    ['an unknown step', edited(midway, { step: 'paused' })],
    ['years left over after finishing', edited(finished, { yearIndex: 1 })],
    ['a keeper with no title', edited(midway, { keepers: [{ ...film(1998), title: undefined }] })],
    ['a keeper from a year still to come', edited(midway, { keepers: [film(2001)] })],
    ['a keeper from outside the run', edited(midway, { keepers: [film(1980)] })],
    ['two keepers from one year', edited(midway, { keepers: [film(1998), film(1998)] })],
    ['finals before the years are done', edited(midway, { finals: gauntlet.finals })],
    [
      "a decade winner that wasn't kept",
      edited(finished, { finals: { ...gauntlet.finals, decadeWinners: [5] } }),
    ],
    [
      'a draw missing a film',
      edited(gauntlet, { finals: { ...gauntlet.finals, draw: [19980, 19990] } }),
    ],
    [
      "a match winner that didn't play",
      edited(gauntlet, { finals: { ...gauntlet.finals, matchWinners: [5] } }),
    ],
    ['finals of the wrong shape', edited(gauntlet, { finals: {} })],
  ])('refuses a run with %s', (_, run) => {
    expect(loadRun(saveRun(run))).toBeNull()
  })
})

describe('the age of a saved run', () => {
  const DAY = 24 * 60 * 60 * 1000
  const loadAfter = (days: number) => loadRun(saveRun(midway), midway.startedAt + days * DAY)

  it('is fine for five months', () => {
    expect(loadAfter(149)).toEqual(midway)
  })

  it("can't reach the six months TMDB lets us keep film details", () => {
    expect(loadAfter(151)).toBeNull()
  })
})

describe('canContinue', () => {
  it('offers a run with a move made and something left to do', () => {
    expect(canContinue(midway)).toBe(true)
    expect(canContinue(finished)).toBe(true)
    expect(canContinue(gauntlet)).toBe(true)
  })

  it("doesn't offer a run with nothing done yet", () => {
    expect(canContinue(null)).toBe(false)
    expect(canContinue(fresh)).toBe(false)
  })

  it("doesn't offer a run that is over", () => {
    const [a] = gauntletFilms(gauntlet)
    const rest = gauntlet.keepers.find((f) => f.id === gauntlet.finals!.draw![2])!
    const crowned = [a!, rest].reduce((run, choice) => pickInFinals(run, choice), gauntlet)
    expect(canContinue(crowned)).toBe(false)
    expect(canContinue(track.years.reduce((run) => skipYear(run), fresh))).toBe(false)
  })

  it("doesn't offer yearly picks from a track that is gone", () => {
    const others = [{ slug: 'all-genres', name: 'All Genres', years: [1998] }]
    expect(canContinue(midway, others)).toBe(false)
    expect(canContinue(midway, [track])).toBe(true)
    // The films it needs are all in the run.
    expect(canContinue(gauntlet, others)).toBe(true)
  })
})

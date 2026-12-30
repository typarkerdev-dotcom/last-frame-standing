// The shortlist rules Tyler set on Dec 22, 2026 (SCRUM-69). The loader stamps
// each list with `version`, so change it whenever a rule here changes.
export const rules = {
  version: '2026-12-22',
  firstYear: 1980,
  /** The last full year of votes. Goes up by one each January. */
  lastYear: 2025,
  /** TMDB genre ids offered as tracks beside All Genres. Horror is 27. */
  genreTracks: [27],
  /** A list shows the top 6 films. With fewer than 5, the year is left out of the track. */
  listSize: 6,
  minListSize: 5,
  minVotes: 100,
  minRuntimeMinutes: 40,
  /** Documentary and TV Movie. */
  excludedGenres: [99, 10770],
}

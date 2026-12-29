import { describe, expect, it } from 'vitest'
import {
  CC_BY_SA_4_URL,
  TMDB_LOGO_PATH,
  TMDB_NOTICE,
  TMDB_URL,
  WIKIPEDIA_CREDIT,
} from '#shared/utils/credits'

// These strings must match the terms notes in SCRUM-70 word for word.
describe('source credits', () => {
  it('uses the current TMDB notice from section 3 of the API terms', () => {
    expect(TMDB_NOTICE).toBe(
      'This website uses TMDB and the TMDB APIs but is not endorsed, certified, or otherwise approved by TMDB.',
    )
  })

  it('does not use the older TMDB notice wording', () => {
    expect(TMDB_NOTICE).not.toContain('is not endorsed or certified by TMDB')
  })

  it('links to TMDB over https', () => {
    expect(TMDB_URL).toBe('https://www.themoviedb.org/')
  })

  it('serves the TMDB logo from the public folder', () => {
    expect(TMDB_LOGO_PATH).toBe('/tmdb-logo.svg')
  })

  it('credits Wikipedia under CC BY-SA 4.0', () => {
    expect(WIKIPEDIA_CREDIT).toBe(
      'Movie facts are adapted from Wikipedia articles and are available under the Creative Commons Attribution-ShareAlike 4.0 License. Each fact links to its source article.',
    )
    expect(CC_BY_SA_4_URL).toBe('https://creativecommons.org/licenses/by-sa/4.0/')
  })
})

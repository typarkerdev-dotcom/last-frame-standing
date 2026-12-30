import { expect, it } from 'vitest'
import { posterSources } from '../../shared/utils/posters'

it('builds TMDB image addresses from a stored path', () => {
  expect(posterSources('/abc.jpg')).toEqual({
    src: 'https://image.tmdb.org/t/p/w342/abc.jpg',
    srcset:
      'https://image.tmdb.org/t/p/w185/abc.jpg 185w, https://image.tmdb.org/t/p/w342/abc.jpg 342w, https://image.tmdb.org/t/p/w500/abc.jpg 500w, https://image.tmdb.org/t/p/w780/abc.jpg 780w',
  })
})

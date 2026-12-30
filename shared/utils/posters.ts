// TMDB serves posters at fixed widths. The database stores only the path.
// https://developer.themoviedb.org/docs/image-basics
const IMAGE_BASE_URL = 'https://image.tmdb.org/t/p'
const WIDTHS = [185, 342, 500]

/** `src` and `srcset` for a poster, so each screen downloads the smallest one that stays sharp. */
export function posterSources(path: string): { src: string; srcset: string } {
  return {
    src: `${IMAGE_BASE_URL}/w342${path}`,
    srcset: WIDTHS.map((width) => `${IMAGE_BASE_URL}/w${width}${path} ${width}w`).join(', '),
  }
}

// Temporary, read-only: counts actor photos in TMDB for SCRUM planning. Uses no database.
import { yearRange } from '../shared/utils/years.ts'
import { creditsOf } from '../server/seed/credits.ts'
import { rules } from '../server/seed/rules.ts'
import { buildShortlists } from '../server/seed/shortlist.ts'
import { createTmdbClient, type TmdbMovie } from '../server/seed/tmdb.ts'
const real = createTmdbClient(process.env.TMDB_TOKEN!)
const films = new Map<number, TmdbMovie>()
const tmdb = { ...real, async getMovie(id: number) { const m = await real.getMovie(id); films.set(id, m); return m } }
const data = await buildShortlists(tmdb, yearRange(rules.firstYear, rules.lastYear), [null, ...rules.genreTracks])
console.log('DATA KEYS', Object.keys(data))
const lists = (data as any).shortlists as any[]
console.log('LIST KEYS', JSON.stringify(lists[0]).slice(0, 300))
const idsOf = (l: any): number[] => (l.films ?? l.movieIds ?? l.filmIds ?? l.movies ?? l.ids).map((f: any) => (typeof f === 'number' ? f : (f.id ?? f.tmdbId)))
const used = new Set(lists.flatMap(idsOf))
const photo = new Map<number, string | null>(), names = new Map<number, string>()
const castOf = (id: number) => creditsOf(films.get(id)!).filter((c) => c.role === 'cast')
for (const id of used) for (const p of films.get(id)!.credits.cast as any[]) { photo.set(p.id, photo.get(p.id) ?? p.profile_path ?? null); names.set(p.id, p.name) }
console.log('films', used.size)
for (const top of [1, 3, 5, 10]) {
  const n = new Map<number, number>()
  for (const id of used) for (const c of castOf(id)) if (c.position <= top) n.set(c.person.id, (n.get(c.person.id) ?? 0) + 1)
  const all = [...n.keys()], miss = all.filter((p) => !photo.get(p))
  console.log(`top ${top}: actors ${all.length}, no photo ${miss.length}`, [2, 3, 4, 5, 8].map((k) => `${k}+ films: ${[...n.values()].filter((v) => v >= k).length}`).join(', '))
  if (top <= 3) console.log('  missing:', miss.map((p) => names.get(p)).join('; '))
  if (top === 3) console.log('  most:', [...n].sort((a, b) => b[1] - a[1]).slice(0, 25).map(([p, v]) => `${names.get(p)} ${v}`).join(', '))
}
// Simulated runs: one actor per film, best billed with a photo not yet kept or shown this year.
const tracks = new Map<string, any[]>()
for (const l of lists) { const k = String(l.genreId ?? 'all'); tracks.set(k, [...(tracks.get(k) ?? []), l]) }
for (const [k, ls] of tracks) {
  ls.sort((a, b) => a.year - b.year)
  let min = 99, shown = 0, deep = 0, off = 0, repeats = 0, runs = 300
  const pos: Record<number, number> = {}
  for (let r = 0; r < runs; r++) {
    const kept = new Set<number>(), seen = new Set<number>()
    for (const l of ls) {
      const here: number[] = []
      for (const f of idsOf(l)) {
        const c = castOf(f).find((c) => photo.get(c.person.id) && !kept.has(c.person.id) && !here.includes(c.person.id))
        if (!c) { off++; continue }
        here.push(c.person.id); shown++; pos[c.position] = (pos[c.position] ?? 0) + 1
        if (c.position > 3) deep++
        if (seen.has(c.person.id)) repeats++
        seen.add(c.person.id)
      }
      min = Math.min(min, here.length)
      kept.add(here[Math.floor(Math.random() * here.length)]!)
    }
  }
  console.log(`track ${k}: years ${ls.length}, fewest choices ${min}, films with nobody ${off}, below 3rd billing ${(100 * deep / shown).toFixed(2)}%, seen before in run ${(100 * repeats / shown).toFixed(1)}%, billing`, JSON.stringify(pos))
}
const all = tracks.get('all')!
for (const l of all.filter((l) => [1980, 1994, 2010, 2019].includes(l.year))) console.log(l.year, idsOf(l).map((f) => `${castOf(f)[0]?.person.name} (${films.get(f)!.title})`).join('; '))
const anim = [...used].filter((id) => films.get(id)!.genres.some((g) => g.id === 16))
console.log('animated films', anim.length, 'on all-genres places', all.flatMap(idsOf).filter((i) => anim.includes(i)).length, 'of', all.flatMap(idsOf).length)

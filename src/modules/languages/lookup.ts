import { lessonsOf, phrasesOf, type Course, type Phrase } from './course'

const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
const cache = new WeakMap<Course, Phrase[]>()

/** «¿Cómo se dice…?»: busca en todo lo que enseña el curso. Primero lo más corto, que es lo más directo. */
export function lookup(c: Course, query: string, limit = 5): Phrase[] {
  const q = plain(query.trim())
  if (q.length < 2) return []
  if (!cache.has(c)) {
    const all = [...lessonsOf(c).flatMap((l) => [...l.words, ...l.slots, ...phrasesOf(l)]), ...(c.comic?.chapters.flatMap((x) => x.words) ?? [])]
    cache.set(c, [...new Map(all.map((p) => [p.t.replace(/\s/g, ''), p])).values()])
  }
  const starts = new RegExp(`(^|[^\\p{L}])${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'u')
  return cache.get(c)!.filter((p) => starts.test(plain(p.es))).sort((a, b) => a.es.length - b.es.length).slice(0, limit)
}

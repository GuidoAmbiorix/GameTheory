import { computed, type Ref } from 'vue'
import { useLive } from '@/modules/shared/composables/useLive'
import { getCurriculum, key, readSet } from '@/db/queries'
import type { Curriculum } from '@/content/schema'
import { db } from '@/db/database'
import { chaptersOf, PATH_LEVELS, PATHS, type PathLevel } from './paths'

export interface LevelState extends PathLevel {
  n: number
  read: number
  total: number
  /** Libros de este nivel que aún no están escritos. */
  missing: number
}

/** Niveles de una especialización. La de Estrategia sale del temario. */
export const pathOf = (id: string, curriculum: Curriculum | null): readonly PathLevel[] =>
  id === 'estrategia'
    ? (curriculum?.levels ?? []).slice(0, PATH_LEVELS).map((l) => ({ title: l.title, goal: l.subtitle, challenge: l.capstone.text, readings: l.books.map((book) => ({ book })) }))
    : (PATHS[id] ?? [])

async function chapterMap() {
  const map = new Map<string, number[]>()
  for (const [slug, n] of (await db.chapters.toCollection().primaryKeys()) as unknown as [string, number][]) map.set(slug, [...(map.get(slug) ?? []), n])
  map.forEach((v) => v.sort((a, b) => a - b))
  return map
}

/** Los diez niveles de una especialización con lo leído en cada uno. */
export function usePaths() {
  const curriculum = useLive(getCurriculum, null)
  const chapters = useLive(chapterMap, new Map<string, number[]>())
  const done = useLive(readSet, new Set<string>())

  const levels = (id: string): LevelState[] =>
    pathOf(id, curriculum.value).map((l, i) => {
      const mine = l.readings.flatMap((r) => chaptersOf(chapters.value.get(r.book) ?? [], r).map((n) => key(r.book, n)))
      return { ...l, n: i + 1, total: mine.length, read: mine.filter((k) => done.value.has(k)).length, missing: l.readings.filter((r) => !chapters.value.has(r.book)).length }
    })
  return { levels, done, ready: computed(() => chapters.value.size > 0) }
}

export function usePath(id: Ref<string>) {
  const { levels, done, ready } = usePaths()
  return { levels: computed(() => levels(id.value)), done, ready }
}

export const isDone = (l: LevelState) => l.total > 0 && !l.missing && l.read === l.total

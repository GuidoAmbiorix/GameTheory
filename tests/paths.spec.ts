import { describe, expect, it } from 'vitest'
import curriculum from '@/content/curriculum.json'
import { catalog } from '@/content/catalog'
import { chaptersOf, PATH_LEVELS, PATHS } from '@/modules/specialties/paths'
import { adultArea, adultBooks } from '@/content/adult'
import { retired } from '@/content/retired'
import { SPECIALTIES } from '@/modules/specialties/specialties'

describe('rutas por especialización', () => {
  const others = SPECIALTIES.filter((s) => s.id !== 'estrategia' && !s.courses)
  it('todas tienen diez niveles', () => {
    expect(curriculum.levels.length).toBeGreaterThanOrEqual(PATH_LEVELS)
    expect(Object.keys(PATHS).sort()).toEqual(others.map((s) => s.id).sort())
    for (const levels of Object.values(PATHS)) expect(levels).toHaveLength(PATH_LEVELS)
  })
  it('cada libro escrito de una especialización está en su ruta', () => {
    for (const s of others) {
      const inPath = PATHS[s.id].flatMap((l) => l.readings.map((r) => r.book))
      expect(s.books.filter((b) => !inPath.includes(b)), s.id).toEqual([])
    }
  })
  it('son 58 libros, todos en el catálogo', () => {
    const all = new Set([...Object.entries(PATHS).filter(([id]) => id !== adultArea?.specialty.id).flatMap(([, ls]) => ls.flatMap((l) => l.readings.map((r) => r.book))), ...curriculum.levels.flatMap((l) => l.books)])
    expect([...all].filter((b) => !catalog[b])).toEqual([])
    expect(all.size).toBe(58)
  })
  it('ningún libro retirado sigue en el catálogo, en una ruta ni en un archivo', () => {
    const live = new Set([...Object.keys(catalog), ...SPECIALTIES.flatMap((s) => s.books), ...curriculum.levels.flatMap((l) => l.books)])
    expect(Object.keys(retired).filter((b) => live.has(b))).toEqual([])
    const files = Object.keys(import.meta.glob('/src/content/books/*.json')).map((f) => f.split('/').pop()!.replace('.json', ''))
    expect(files.sort()).toEqual(Object.keys(catalog).filter((b) => !adultBooks.some((a) => a.slug === b)).sort())
  })
  it('una lectura de un solo capítulo da ese capítulo', () => {
    expect(chaptersOf(['a', 'b', 'c'], { book: 'x', chapter: 2 })).toEqual(['b'])
  })
  it('un libro repartido aparece en sus dos partes y no pierde capítulos', () => {
    for (const levels of Object.values(PATHS)) {
      const parts = levels.flatMap((l) => l.readings).filter((r) => r.part)
      for (const r of parts) expect(parts.filter((p) => p.book === r.book).map((p) => p.part)).toEqual([1, 2])
    }
    const ch = [1, 2, 3, 4, 5]
    expect([...chaptersOf(ch, { book: 'x', part: 1 }), ...chaptersOf(ch, { book: 'x', part: 2 })]).toEqual(ch)
  })
})

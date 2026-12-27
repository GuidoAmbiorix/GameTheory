import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import curriculum from '@/content/curriculum.json'
import { db } from '@/db/database'
import { adultArea } from '@/content/adult'
import { SPECIALTIES, seatsFrom } from '@/modules/specialties/specialties'
import { actionOfDay, pickOfDay } from '@/modules/specialties/action'

describe('especializaciones', () => {
  const open = SPECIALTIES.filter((s) => s.id !== adultArea?.specialty.id && !s.courses)
  it('las publicadas son nueve, cada libro está en una sola y el temario no nombra otros', () => {
    expect(open).toHaveLength(9)
    const mine = open.flatMap((s) => s.books)
    expect(new Set(mine).size).toBe(mine.length)
    const listed = curriculum.levels.flatMap((l) => l.books)
    expect(new Set(listed).size).toBe(listed.length)
    expect(listed.filter((b) => !mine.includes(b))).toEqual([])
  })
  it('ningún asiento está vacío: tiene libros o cursos', () => {
    expect(SPECIALTIES.filter((s) => !s.books.length && !s.courses)).toEqual([])
  })
  it('el asiento suma los capítulos de sus libros', () => {
    const seats = seatsFrom([{ book: { slug: 'influence' }, read: 1, total: 4 }, { book: { slug: 'getting-to-yes' }, read: 2, total: 8 }])
    expect(seats.find((s) => s.id === 'influencia')).toMatchObject({ read: 3, total: 12, share: 0.25 })
    expect(seats.find((s) => s.id === 'palabra')).toMatchObject({ total: 0, share: 0 })
    expect(seatsFrom([], { idiomas: { read: 5, total: 50 } }).find((s) => s.id === 'idiomas')).toMatchObject({ share: 0.1 })
  })
})

describe('acción del día', () => {
  const idea = (n: number) => ({ title: `Idea ${n}`, simple: '', lesson: '', life: `Haz ${n}` })
  const chapter = (number: number) => ({ bookSlug: 'a', number, title: `Cap ${number}`, ideas: [idea(0), idea(1), idea(2)] }) as never
  const at = (d: number, h = 10) => new Date(2026, 0, d, h)
  beforeEach(async () => {
    await Promise.all([db.books.clear(), db.chapters.clear(), db.progress.clear(), db.missions.clear(), db.meta.clear()])
    await db.books.put({ slug: 'a', title: 'Libro A', level: 1 } as never)
    await db.chapters.bulkPut([chapter(1), chapter(2)])
    await db.meta.put({ key: 'curriculum', value: { levels: [{ level: 1, books: ['a'] }] } } as never)
  })

  it('no depende del orden de los candidatos', () => {
    const ids = ['a#1#0', 'a#1#1', 'a#2#0', 'b#3#4']
    expect(pickOfDay(ids, '2026-01-05')).toBe(pickOfDay([...ids].reverse(), '2026-01-05'))
    expect(pickOfDay([], '2026-01-05')).toBeNull()
  })
  it('sin nada leído sale del primer capítulo y no cambia al leer ese mismo día', async () => {
    const first = await actionOfDay(at(5))
    expect(first).toMatchObject({ bookSlug: 'a', chapter: 1, done: false })
    await db.progress.put({ bookSlug: 'a', chapter: 1, readAt: at(5, 12).toISOString() })
    expect(await actionOfDay(at(5, 20))).toEqual(first)
  })
  it('la cumplida hoy sigue a la vista y otro día no se repite', async () => {
    await db.progress.put({ bookSlug: 'a', chapter: 2, readAt: at(1).toISOString() })
    const a = (await actionOfDay(at(5)))!
    expect(a.chapter).toBe(2)
    await db.missions.put({ id: `a#2#${a.idea}`, bookSlug: 'a', chapter: 2, idea: a.idea, level: 1, doneAt: at(5, 11).toISOString() })
    expect(await actionOfDay(at(5, 20))).toEqual({ ...a, done: true })
    for (let d = 6; d < 30; d++) expect((await actionOfDay(at(d)))!.idea).not.toBe(a.idea)
  })
})

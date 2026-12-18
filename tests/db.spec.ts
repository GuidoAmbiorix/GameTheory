import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { GTDatabase } from '@/db/database'
import { seedContent, type ContentBundle } from '@/db/seed'
import { exportUserData, importUserData } from '@/db/backup'
import type { Book, Concept, Curriculum } from '@/content/schema'

const concepts: Concept[] = [
  { slug: 'equilibrio-de-nash', term: 'Equilibrio de Nash', definition: 'd' },
  { slug: 'compromiso', term: 'Compromiso', definition: 'd' },
]
const curriculum: Curriculum = {
  title: 'GT',
  intro: 'i',
  levels: [{ level: 1, title: 't', subtitle: 's', intro: 'i', outcomes: ['o'], books: ['a', 'b'], capstone: { title: 'c', text: 't', cases: [] } }],
}
function book(slug: string, version = 1, chapters = 2): Book {
  return {
    slug,
    title: slug.toUpperCase(),
    author: 'Autor',
    level: 1,
    order: 1,
    version,
    intro: 'i',
    whyItMatters: 'w',
    chapters: Array.from({ length: chapters }, (_, i) => ({
      number: i + 1,
      title: `Cap ${i + 1}`,
      centralIdea: 'c',
      lede: 'l',
      simple: ['s'],
      rules: [],
      ideas: [{ title: 'I', story: 'S', simple: 'Si', lesson: 'L', life: 'V' }],
      leaderChecks: [],
      morals: [],
      keyTerms: i === 0 ? ['equilibrio-de-nash', 'compromiso'] : ['compromiso'],
      exercises: [{ id: `${slug}-c${i + 1}-e1`, statement: 'st', solution: ['p1'] }],
    })),
  }
}
const bundle = (books: Book[]): ContentBundle => ({ books, concepts, curriculum })

let db: GTDatabase
let n = 0
beforeEach(() => {
  db = new GTDatabase(`test-${n++}`)
})
afterEach(async () => {
  db.close()
})

describe('seedContent', () => {
  it('inserta libros, capítulos, conceptos, enlaces y ejercicios', async () => {
    const r = await seedContent(db, bundle([book('a'), book('b')]))
    expect(r.seeded.sort()).toEqual(['a', 'b'])
    expect(await db.books.count()).toBe(2)
    expect(await db.chapters.count()).toBe(4)
    expect(await db.concepts.count()).toBe(2)
    expect(await db.conceptLinks.where('conceptSlug').equals('compromiso').count()).toBe(4)
    expect(await db.exercises.count()).toBe(4)
    expect((await db.books.get('a'))?.chapterCount).toBe(2)
    expect((await db.meta.get('curriculum'))?.value).toEqual(curriculum)
  })

  it('omite libros con la misma versión', async () => {
    await seedContent(db, bundle([book('a')]))
    const r = await seedContent(db, bundle([book('a')]))
    expect(r.seeded).toEqual([])
    expect(r.skipped).toEqual(['a'])
  })

  it('resiembra solo el libro con versión nueva y borra sus capítulos viejos', async () => {
    await seedContent(db, bundle([book('a', 1, 3), book('b')]))
    const r = await seedContent(db, bundle([book('a', 2, 1), book('b')]))
    expect(r.seeded).toEqual(['a'])
    expect(await db.chapters.where('bookSlug').equals('a').count()).toBe(1)
    expect(await db.exercises.where('bookSlug').equals('a').count()).toBe(1)
    expect(await db.chapters.where('bookSlug').equals('b').count()).toBe(2)
  })

  it('nunca toca progreso, notas ni marcadores', async () => {
    await db.progress.add({ bookSlug: 'a', chapter: 1, readAt: '2026-01-01' })
    await db.notes.add({ text: 'mi nota', createdAt: 'x', updatedAt: 'x', bookSlug: 'a', chapter: 1 })
    await db.bookmarks.add({ label: 'b', route: '/libro/a/1', createdAt: 'x' })
    await seedContent(db, bundle([book('a', 5)]), { force: true })
    expect(await db.progress.count()).toBe(1)
    expect(await db.notes.count()).toBe(1)
    expect(await db.bookmarks.count()).toBe(1)
  })

  it('omite un libro inválido sin bloquear los demás', async () => {
    const bad = book('malo')
    bad.chapters[0].keyTerms = ['no-existe']
    const r = await seedContent(db, bundle([bad, book('a')]))
    expect(r.invalid.map((i) => i.slug)).toEqual(['malo'])
    expect(r.seeded).toEqual(['a'])
    expect(await db.books.get('malo')).toBeUndefined()
  })

  it('force resiembra aunque la versión no cambie', async () => {
    await seedContent(db, bundle([book('a')]))
    const r = await seedContent(db, bundle([book('a')]), { force: true })
    expect(r.seeded).toEqual(['a'])
  })
})

describe('respaldo', () => {
  it('exporta e importa (reemplazar) sin perder datos', async () => {
    await db.progress.bulkAdd([
      { bookSlug: 'a', chapter: 1, readAt: '2026-01-01' },
      { bookSlug: 'a', chapter: 2, readAt: '2026-01-02' },
    ])
    await db.notes.add({ text: 'n', createdAt: 'x', updatedAt: 'x' })
    await db.bookmarks.add({ label: 'b', route: '/r', createdAt: 'x' })
    const data = await exportUserData(db)
    expect(data.app).toBe('game-theory')

    const other = new GTDatabase(`test-${n++}`)
    await other.notes.add({ text: 'vieja', createdAt: 'x', updatedAt: 'x' })
    const r = await importUserData(other, JSON.parse(JSON.stringify(data)), 'replace')
    expect(r).toEqual({ progress: 2, notes: 1, bookmarks: 1 })
    expect((await other.notes.toArray()).map((x) => x.text)).toEqual(['n'])
    other.close()
  })

  it('importar en modo combinar conserva lo existente', async () => {
    await db.notes.add({ text: 'vieja', createdAt: 'x', updatedAt: 'x' })
    await importUserData(db, { app: 'game-theory', version: 1, exportedAt: 'x', progress: [], notes: [{ text: 'nueva', createdAt: 'x', updatedAt: 'x' }], bookmarks: [] }, 'merge')
    expect((await db.notes.toArray()).map((x) => x.text).sort()).toEqual(['nueva', 'vieja'])
  })

  it('rechaza archivos que no son respaldos de la app', async () => {
    await expect(importUserData(db, { hola: 1 }, 'merge')).rejects.toThrow('no es un respaldo de Game Theory')
  })
})

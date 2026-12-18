import type { GTDatabase } from './database'
import {
  validateBook,
  validateConcepts,
  validateCurriculum,
  type Book,
  type Concept,
  type Curriculum,
  type ValidationIssue,
} from '@/content/schema'

export interface ContentBundle {
  books: Book[]
  concepts: Concept[]
  curriculum: Curriculum
}
export interface SeedResult {
  seeded: string[]
  skipped: string[]
  invalid: { slug: string; issues: ValidationIssue[] }[]
}

/**
 * Carga el contenido en la DB. Solo resiembra los libros cuya `version` cambió (o todos con `force`).
 * Un libro inválido se omite y se reporta; los demás siguen. Las tablas del usuario no se tocan.
 */
export async function seedContent(db: GTDatabase, bundle: ContentBundle, opts: { force?: boolean } = {}): Promise<SeedResult> {
  const result: SeedResult = { seeded: [], skipped: [], invalid: [] }

  const conceptIssues = validateConcepts(bundle.concepts)
  if (conceptIssues.length) throw new Error(`Glosario inválido: ${conceptIssues.map((i) => `${i.path} ${i.message}`).join('; ')}`)
  const conceptSlugs = new Set(bundle.concepts.map((c) => c.slug))

  const valid: Book[] = []
  for (const b of bundle.books) {
    const issues = validateBook(b, conceptSlugs)
    if (issues.length) result.invalid.push({ slug: b.slug ?? '(sin slug)', issues })
    else valid.push(b)
  }
  const cur = validateCurriculum(bundle.curriculum, new Set(valid.map((b) => b.slug)))
  if (cur.issues.length) throw new Error(`Currículo inválido: ${cur.issues.map((i) => `${i.path} ${i.message}`).join('; ')}`)

  await db.transaction('rw', [db.books, db.chapters, db.concepts, db.conceptLinks, db.exercises, db.meta], async () => {
    await db.concepts.clear()
    await db.concepts.bulkPut(bundle.concepts)
    await db.meta.put({ key: 'curriculum', value: bundle.curriculum })

    for (const b of valid) {
      const current = await db.books.get(b.slug)
      if (!opts.force && current && current.version === b.version) {
        result.skipped.push(b.slug)
        continue
      }
      await db.chapters.where('bookSlug').equals(b.slug).delete()
      await db.conceptLinks.where('bookSlug').equals(b.slug).delete()
      await db.exercises.where('bookSlug').equals(b.slug).delete()

      const { chapters, ...meta } = b
      await db.books.put({ ...meta, chapterCount: chapters.length })
      await db.chapters.bulkPut(chapters.map((c) => ({ ...c, bookSlug: b.slug })))
      await db.conceptLinks.bulkAdd(
        chapters.flatMap((c) => [...new Set(c.keyTerms)].map((t) => ({ conceptSlug: t, bookSlug: b.slug, chapter: c.number }))),
      )
      await db.exercises.bulkPut(chapters.flatMap((c) => c.exercises.map((e) => ({ ...e, bookSlug: b.slug, chapter: c.number }))))
      result.seeded.push(b.slug)
    }

    // Libros que ya no existen en el contenido se retiran de la DB.
    const keep = new Set(valid.map((b) => b.slug))
    for (const slug of (await db.books.toCollection().primaryKeys()) as string[]) {
      if (keep.has(slug)) continue
      await db.books.delete(slug)
      await db.chapters.where('bookSlug').equals(slug).delete()
      await db.conceptLinks.where('bookSlug').equals(slug).delete()
      await db.exercises.where('bookSlug').equals(slug).delete()
    }
  })
  return result
}

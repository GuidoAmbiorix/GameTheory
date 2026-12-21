import { db, type BookRow, type ChapterRow, type MissionRow, type NoteRow, type ReadingPosRow } from './database'
import type { Curriculum } from '@/content/schema'

export const key = (bookSlug: string, chapter: number) => `${bookSlug}#${chapter}`

export async function getCurriculum(): Promise<Curriculum | null> {
  return ((await db.meta.get('curriculum'))?.value as Curriculum) ?? null
}

export async function listBooks(): Promise<BookRow[]> {
  return db.books.orderBy('order').toArray()
}

export interface ChapterSummary {
  bookSlug: string
  number: number
  title: string
  centralIdea: string
}
export async function listChapters(bookSlug: string): Promise<ChapterSummary[]> {
  const rows = await db.chapters.where('bookSlug').equals(bookSlug).toArray()
  return rows.sort((a, b) => a.number - b.number).map(({ bookSlug, number, title, centralIdea }) => ({ bookSlug, number, title, centralIdea }))
}

export async function getChapter(bookSlug: string, n: number): Promise<ChapterRow | undefined> {
  return db.chapters.get([bookSlug, n])
}

/** Conjunto de capítulos leídos con clave `slug#n`. */
export async function readSet(): Promise<Set<string>> {
  return new Set((await db.progress.toArray()).map((p) => key(p.bookSlug, p.chapter)))
}

export async function toggleRead(bookSlug: string, chapter: number, read: boolean) {
  if (read) await db.progress.put({ bookSlug, chapter, readAt: new Date().toISOString() })
  else await db.progress.delete([bookSlug, chapter])
}

export interface BookProgress {
  book: BookRow
  read: number
  total: number
  pct: number
}
export async function booksProgress(): Promise<BookProgress[]> {
  const [books, progress] = await Promise.all([listBooks(), db.progress.toArray()])
  const valid = new Set((await db.chapters.toCollection().primaryKeys()).map((k) => key(...(k as [string, number]))))
  return books.map((book) => {
    const read = progress.filter((p) => p.bookSlug === book.slug && valid.has(key(p.bookSlug, p.chapter))).length
    return { book, read, total: book.chapterCount, pct: book.chapterCount ? Math.round((read / book.chapterCount) * 100) : 0 }
  })
}

/** Primer capítulo no leído siguiendo el orden del currículo. */
export async function nextToRead(): Promise<{ book: BookRow; chapter: ChapterSummary } | null> {
  const cur = await getCurriculum()
  const done = await readSet()
  const order = cur ? cur.levels.flatMap((l) => l.books) : (await listBooks()).map((b) => b.slug)
  for (const slug of order) {
    const book = await db.books.get(slug)
    if (!book) continue
    const chapter = (await listChapters(slug)).find((c) => !done.has(key(slug, c.number)))
    if (chapter) return { book, chapter }
  }
  return null
}

export async function addNote(n: Omit<NoteRow, 'id' | 'createdAt' | 'updatedAt'>) {
  const now = new Date().toISOString()
  return db.notes.add({ ...n, createdAt: now, updatedAt: now })
}
export async function updateNote(id: number, text: string) {
  return db.notes.update(id, { text, updatedAt: new Date().toISOString() })
}
export async function deleteNote(id: number) {
  return db.notes.delete(id)
}

export async function toggleBookmark(route: string, label: string) {
  const existing = await db.bookmarks.where('route').equals(route).first()
  if (existing?.id) await db.bookmarks.delete(existing.id)
  else await db.bookmarks.add({ route, label, createdAt: new Date().toISOString() })
}

export async function getReadingPos(bookSlug: string, chapter: number): Promise<ReadingPosRow | undefined> {
  return db.readingPos.get([bookSlug, chapter])
}

/** Guarda la posición (`ratio`) y lo visto (`seen`); `maxRatio` solo crece, así volver atrás no resta lo leído. */
export async function saveReadingPos(bookSlug: string, chapter: number, ratio: number, seen: number, pagesEq: number) {
  await db.transaction('rw', db.readingPos, async () => {
    const prev = await db.readingPos.get([bookSlug, chapter])
    const maxRatio = Math.max(prev?.maxRatio ?? 0, seen)
    if (prev && prev.ratio === ratio && prev.maxRatio === maxRatio && prev.pagesEq === pagesEq) return
    await db.readingPos.put({ bookSlug, chapter, ratio, maxRatio, pagesEq, updatedAt: new Date().toISOString() })
  })
}

export const missionId = (bookSlug: string, chapter: number, idea: number) => `${bookSlug}#${chapter}#${idea}`

export async function missionsOf(bookSlug: string, chapter: number): Promise<Set<number>> {
  const rows = await db.missions.where('bookSlug').equals(bookSlug).toArray()
  return new Set(rows.filter((m) => m.chapter === chapter).map((m) => m.idea))
}

export async function toggleMission(m: Omit<MissionRow, 'id' | 'doneAt'>, done: boolean) {
  const id = missionId(m.bookSlug, m.chapter, m.idea)
  if (done) await db.missions.put({ ...m, id, doneAt: new Date().toISOString() })
  else await db.missions.delete(id)
}

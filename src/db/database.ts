import Dexie, { type Table } from 'dexie'
import type { Book, Chapter, Concept, Exercise } from '@/content/schema'

export interface BookRow extends Omit<Book, 'chapters'> {
  chapterCount: number
}
export interface ChapterRow extends Chapter {
  bookSlug: string
}
export interface ConceptLinkRow {
  id?: number
  conceptSlug: string
  bookSlug: string
  chapter: number
}
export interface ExerciseRow extends Exercise {
  bookSlug: string
  chapter: number
}
export interface ProgressRow {
  bookSlug: string
  chapter: number
  readAt: string
}
export interface NoteRow {
  id?: number
  bookSlug?: string
  chapter?: number
  conceptSlug?: string
  text: string
  createdAt: string
  updatedAt: string
}
export interface BookmarkRow {
  id?: number
  label: string
  route: string
  createdAt: string
}
export interface MetaRow {
  key: string
  value: unknown
}

/** Tablas de contenido: se reconstruyen al sembrar. Las de usuario (progress, notes, bookmarks) nunca se tocan al sembrar. */
export const CONTENT_TABLES = ['books', 'chapters', 'concepts', 'conceptLinks', 'exercises', 'meta'] as const
export const USER_TABLES = ['progress', 'notes', 'bookmarks'] as const

export class GTDatabase extends Dexie {
  books!: Table<BookRow, string>
  chapters!: Table<ChapterRow, [string, number]>
  concepts!: Table<Concept, string>
  conceptLinks!: Table<ConceptLinkRow, number>
  exercises!: Table<ExerciseRow, string>
  progress!: Table<ProgressRow, [string, number]>
  notes!: Table<NoteRow, number>
  bookmarks!: Table<BookmarkRow, number>
  meta!: Table<MetaRow, string>

  constructor(name = 'game-theory') {
    super(name)
    this.version(1).stores({
      books: 'slug,level,order',
      chapters: '[bookSlug+number],bookSlug',
      concepts: 'slug',
      conceptLinks: '++id,conceptSlug,bookSlug,[bookSlug+chapter]',
      exercises: 'id,bookSlug,[bookSlug+chapter]',
      progress: '[bookSlug+chapter],bookSlug',
      notes: '++id,bookSlug,conceptSlug,[bookSlug+chapter]',
      bookmarks: '++id,route',
      meta: 'key',
    })
  }
}

export const db = new GTDatabase()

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
  /** Identificador estable entre dispositivos (el `id` numérico es local). */
  uid?: string
  bookSlug?: string
  chapter?: number
  conceptSlug?: string
  text: string
  createdAt: string
  updatedAt: string
}
export interface BookmarkRow {
  id?: number
  uid?: string
  label: string
  route: string
  createdAt: string
}
/** Dónde quedó la lectura de un capítulo. `ratio` sobrevive a cambios de tamaño de página; `pagesEq` son páginas estándar (≈1500 caracteres) para la experiencia. */
export interface ReadingPosRow {
  bookSlug: string
  chapter: number
  ratio: number
  maxRatio: number
  pagesEq: number
  updatedAt: string
}
/** Misión «En tu vida» aplicada. id = `${bookSlug}#${chapter}#${idea}`. */
export interface MissionRow {
  id: string
  bookSlug: string
  chapter: number
  idea: number
  level: number
  doneAt: string
}
export type GameId = 'nim' | 'hex' | 'poker' | 'domino' | 'chess'
export type GymId = 'relampago' | 'visual' | 'regla' | 'calibracion' | 'dilema' | 'niebla' | 'trenes' | 'subasta' | 'mentiroso'
/** Resultado de un juego. id: `juego:lesson:<lección>`, `juego:guess:<lección>:<paso>` o `juego:match:<uuid>`. */
/** Cursos de idiomas: `idioma-japones`. */
export type CourseGameId = `idioma-${string}`
export interface GameRecordRow {
  id: string
  /** `mesa`: misiones ganadas en equipo. */
  game: GameId | GymId | CourseGameId | 'mesa'
  kind: 'lesson' | 'guess' | 'match'
  ref: string
  result: 'done' | 'win' | 'loss' | 'draw'
  /** 1–4 en partidas contra la máquina; 0 en lecciones. */
  difficulty: number
  at: string
  /** Medida principal de un ejercicio del gimnasio (ms, Brier, puntos…). */
  score?: number
  /** Detalle numérico del ejercicio. */
  data?: Record<string, number>
}
/** Repaso espaciado de una tarjeta. id: `japones:letra:あ` o `japones:frase:…`. */
export interface ReviewRow {
  id: string
  /** Escalón: cuanto más alto, más días hasta el próximo repaso. */
  box: number
  /** Día en que toca (AAAA-MM-DD). */
  due: string
  /** Día en que se vio por primera vez. */
  since: string
  at: string
}
export type StudyKind = 'idioma' | 'libro' | 'ruta' | 'libre'
/** Bloque del calendario, de una vez o repetido por semanas. */
export interface EventRow {
  uid: string
  title: string
  kind: StudyKind
  /** Curso, libro o especialización. */
  ref?: string
  /** Capítulo elegido; sin él, toca el siguiente sin leer. */
  chapter?: number
  day: string
  time: string
  minutes: number
  /** Días de la semana en que se repite (0 = domingo). Vacío: una sola vez. */
  weekdays: number[]
  until?: string
  /** Días en que esta repetición se quitó o se movió. */
  skip?: string[]
  updatedAt: string
}
/** Bloque cumplido. id: `${uid}|${día}`. */
export interface EventDoneRow {
  id: string
  at: string
}
export interface GoalRow {
  uid: string
  title: string
  kind: StudyKind
  ref?: string
  /** Nivel que hay que terminar, en idiomas y especializaciones. */
  level?: number
  day: string
  doneAt?: string
  updatedAt: string
}
export interface ProfileRow {
  key: string
  value: unknown
  updatedAt: string
}
/** Borrado pendiente de propagar a otros dispositivos. key = `${tabla}:${clave}`. */
export interface TombstoneRow {
  key: string
  deletedAt: string
}
export const newUid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`)

export interface MetaRow {
  key: string
  value: unknown
}

/** Tablas de contenido: se reconstruyen al sembrar. Las de usuario (progress, notes, bookmarks) nunca se tocan al sembrar. */
export const CONTENT_TABLES = ['books', 'chapters', 'concepts', 'conceptLinks', 'exercises', 'meta'] as const
export const USER_TABLES = ['progress', 'notes', 'bookmarks', 'readingPos', 'missions', 'profile', 'tombstones', 'gameRecords', 'reviews', 'events', 'eventDone', 'goals'] as const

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
  readingPos!: Table<ReadingPosRow, [string, number]>
  missions!: Table<MissionRow, string>
  profile!: Table<ProfileRow, string>
  tombstones!: Table<TombstoneRow, string>
  gameRecords!: Table<GameRecordRow, string>
  reviews!: Table<ReviewRow, string>
  events!: Table<EventRow, string>
  eventDone!: Table<EventDoneRow, string>
  goals!: Table<GoalRow, string>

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
    this.version(2).stores({
      readingPos: '[bookSlug+chapter],bookSlug',
      missions: 'id,bookSlug,level',
      profile: 'key',
    })
    this.version(3)
      .stores({
        notes: '++id,uid,bookSlug,conceptSlug,[bookSlug+chapter]',
        bookmarks: '++id,uid,route',
        tombstones: 'key',
      })
      .upgrade(async (tx) => {
        await tx.table('notes').toCollection().modify((n: NoteRow) => { n.uid ??= newUid() })
        await tx.table('bookmarks').toCollection().modify((b: BookmarkRow) => { b.uid ??= newUid() })
      })
    this.version(4).stores({ gameRecords: 'id,game,kind' })
    this.version(5).stores({ reviews: 'id,due', events: 'uid', eventDone: 'id', goals: 'uid,day' })
    // Toda nota o marcador nuevo (incluidos los de un respaldo) recibe su uid.
    this.notes.hook('creating', (_k, obj) => { obj.uid ??= newUid() })
    this.bookmarks.hook('creating', (_k, obj) => { obj.uid ??= newUid() })
  }
}

export const db = new GTDatabase()

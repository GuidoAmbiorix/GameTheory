import { shallowRef } from 'vue'
import { db, type CourseGameId } from '@/db/database'
import { dayOf } from '@/modules/shared/day'
import { joinComics, parseComic } from './comic'
import { lessonsOf, type Course } from './course'
import { cardsOf, dueCards, grade, type Card, type Grade } from './srs'

// Cada archivo de src/content/idiomas es un idioma: basta con añadirlo para que aparezca.
const files = import.meta.glob<Course>('/src/content/idiomas/*.json', { import: 'default' })
const comics = import.meta.glob<string>('/docs/manga/*.txt', { query: '?raw', import: 'default' })
const idOf = (path: string) => path.split('/').pop()!.replace('.json', '')
const loaded = new Map<string, Promise<Course>>()

export const COURSE_IDS = Object.keys(files).map(idOf).sort()
export function loadCourse(id: string): Promise<Course> | undefined {
  const path = Object.keys(files).find((p) => idOf(p) === id)
  if (!path) return undefined
  if (!loaded.has(id)) loaded.set(id, files[path]().catch((e) => { loaded.delete(id); throw e }))
  return loaded.get(id)
}
/** Cursos ya cargados. Las consultas en vivo los leen de aquí: esperar un archivo a mitad de consulta la desconecta de la base. */
export const courses = shallowRef<Course[]>([])
export async function loadCourses() {
  if (!courses.value.length) {
    const [list, texts] = await Promise.all([Promise.all(COURSE_IDS.map((id) => loadCourse(id)!)), Promise.all(Object.values(comics).map((f) => f()))])
    const all = joinComics(texts.map(parseComic))
    courses.value = list.map((c) => ({ ...c, comic: all.find((x) => x.lang === c.id) }))
  }
  return courses.value
}
export const courseById = (id: string) => courses.value.find((c) => c.id === id)

export const gameOf = (course: string): CourseGameId => `idioma-${course}`

export async function lessonsDone(course: string): Promise<Set<string>> {
  const rows = await db.gameRecords.where('game').equals(gameOf(course)).toArray()
  return new Set(rows.filter((r) => r.kind === 'lesson').map((r) => r.ref))
}

export interface CourseState {
  course: Course
  done: Set<string>
  read: number
  total: number
  due: number
  fresh: number
  /** Siguiente lección sin hacer. */
  next?: { id: string; title: string; level: number }
}
export async function courseState(course: Course, now = new Date()): Promise<CourseState> {
  const [done, reviews] = await Promise.all([lessonsDone(course.id), db.reviews.toArray()])
  const all = lessonsOf(course)
  const { due, fresh } = dueCards(cardsOf(course, done), reviews, dayOf(now))
  const level = course.levels.findIndex((l) => l.lessons.some((x) => !done.has(x.id)))
  const next = course.levels[level]?.lessons.find((x) => !done.has(x.id))
  return { course, done, read: all.filter((l) => done.has(l.id)).length, total: all.length, due: due.length, fresh: fresh.length, next: next && { id: next.id, title: next.title, level: level + 1 } }
}

/** Avance de todos los idiomas juntos, para su asiento en la mesa. */
export async function languagesShare(list: Course[]): Promise<{ read: number; total: number }> {
  const all = await Promise.all(list.map(async (c) => ({ done: await lessonsDone(c.id), ls: lessonsOf(c) })))
  // Cuenta el idioma más avanzado: tener otro sin empezar no debe restar.
  return all.map(({ done, ls }) => ({ read: ls.filter((l) => done.has(l.id)).length, total: ls.length })).sort((a, b) => b.read / b.total - a.read / a.total)[0] ?? { read: 0, total: 0 }
}

export async function saveGrade(card: Card, g: Grade, now = new Date()) {
  await db.transaction('rw', db.reviews, async () => {
    await db.reviews.put(grade(await db.reviews.get(card.id), card.id, g, now, dayOf(now)))
  })
}

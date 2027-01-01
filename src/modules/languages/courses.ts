import { shallowRef } from 'vue'
import { db, type CourseGameId } from '@/db/database'
import { dayOf } from '@/modules/shared/day'
import { joinComics, parseComic } from './comic'
import type { Course } from './course'
import { loadNovel } from './novels'
import { grade, type Grade } from './srs'
import type { BaseCourse } from './talk'

// Cada archivo de src/content/idiomas es un idioma: basta con añadirlo para que aparezca.
const files = import.meta.glob<Course>('/src/content/idiomas/*.json', { import: 'default' })
const comics = import.meta.glob<string>('/docs/manga/*.txt', { query: '?raw', import: 'default' })
const talks = import.meta.glob<BaseCourse>('/src/content/hablar/*/base.json', { import: 'default' })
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
    const [list, texts, spoken, novels] = await Promise.all([
      Promise.all(COURSE_IDS.map((id) => loadCourse(id)!)),
      Promise.all(Object.values(comics).map((f) => f())),
      Promise.all(COURSE_IDS.map((id) => talks[`/src/content/hablar/${id}/base.json`]?.())),
      Promise.all(COURSE_IDS.map(loadNovel)),
    ])
    const all = joinComics(texts.map(parseComic))
    courses.value = list.map((c, i) => ({ ...c, classes: spoken[i]?.classes.map(({ id, title }) => ({ id, title })), novel: novels[i], comic: all.find((x) => x.lang === c.id) }))
  }
  return courses.value
}
export const courseById = (id: string) => courses.value.find((c) => c.id === id)

/** Dónde guarda el profesor lo que recuerda de ti. */
export const memoryKey = (course: string) => `hablar:${course}`
const classStep = (id: string) => `clase:${id}`
export const gameOf = (course: string): CourseGameId => `idioma-${course}`

/** Clases de Hablar aprobadas y capítulos leídos. */
export async function lessonsDone(course: string): Promise<Set<string>> {
  const [rows, talk] = await Promise.all([db.gameRecords.where('game').equals(gameOf(course)).toArray(), db.profile.get(memoryKey(course))])
  const classes = (talk?.value as { done?: string[] } | undefined)?.done ?? []
  return new Set([...rows.filter((r) => r.kind === 'lesson').map((r) => r.ref), ...classes.map(classStep)])
}

export interface Step {
  id: string
  title: string
  to: string
  minutes: number
}
// Una clase se repite y se practica en la charla sin fin; un capítulo se lee y se relee.
const CLASS_MINUTES = 60
const CHAPTER_MINUTES = 40
const NOVEL_MINUTES = 15
/** Lo que hay que hacer en un idioma: las clases, cada mundo de la novela y cada arco del manhwa. */
export function partsOf(c: Course): { title: string; steps: Step[] }[] {
  const chapters = c.comic?.chapters ?? []
  const books = c.novel?.books ?? []
  return [
    { title: 'Hablar', steps: (c.classes ?? []).map((x) => ({ id: classStep(x.id), title: x.title, to: `/idiomas/${c.id}/hablar`, minutes: CLASS_MINUTES })) },
    ...[...new Set(books.map((x) => x.world))].map((title) => ({
      title: `Novela: ${title}`,
      steps: books.filter((x) => x.world === title).flatMap((b) => b.chapters).map((x) => ({ id: x.id, title: x.title, to: `/idiomas/${c.id}/novela/${x.id}`, minutes: NOVEL_MINUTES })),
    })),
    ...[...new Set(chapters.map((x) => x.arc))].map((title) => ({
      title: `Manhwa: ${title}`,
      steps: chapters.filter((x) => x.arc === title).map((x) => ({ id: x.id, title: x.title, to: `/idiomas/${c.id}/manhwa/${x.id}`, minutes: CHAPTER_MINUTES })),
    })),
  ].filter((p) => p.steps.length)
}

export interface CourseState {
  course: Course
  done: Set<string>
  read: number
  total: number
  nextClass?: Step
  nextNovel?: Step
  nextChapter?: Step
}
export async function courseState(course: Course): Promise<CourseState> {
  const done = await lessonsDone(course.id)
  const steps = partsOf(course).flatMap((p) => p.steps)
  const left = steps.filter((x) => !done.has(x.id))
  const isNovel = (x: Step) => x.id.startsWith('novela-')
  const isClass = (x: Step) => x.id.startsWith(classStep(''))
  return { course, done, read: steps.length - left.length, total: steps.length, nextClass: left.find(isClass), nextNovel: left.find(isNovel), nextChapter: left.find((x) => !isClass(x) && !isNovel(x)) }
}

/** Avance de todos los idiomas juntos, para su asiento en la mesa. */
export async function languagesShare(list: Course[]): Promise<{ read: number; total: number }> {
  const all = await Promise.all(list.map(courseState))
  // Cuenta el idioma más avanzado: tener otro sin empezar no debe restar.
  return all.map(({ read, total }) => ({ read, total })).sort((a, b) => b.read / b.total - a.read / a.total)[0] ?? { read: 0, total: 0 }
}

export async function saveGrade(id: string, g: Grade, now = new Date()) {
  await db.transaction('rw', db.reviews, async () => {
    await db.reviews.put(grade(await db.reviews.get(id), id, g, now, dayOf(now)))
  })
}

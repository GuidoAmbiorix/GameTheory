import { db, newUid, type EventRow, type GoalRow } from '@/db/database'
import { bury, getCurriculum, key, listChapters, readSet } from '@/db/queries'
import { dayOf } from '@/modules/shared/day'
import { courseById, courseState, lessonsDone, partsOf } from '@/modules/languages/courses'
import { chaptersOf } from '@/modules/specialties/paths'
import { pathOf } from '@/modules/specialties/usePath'
import { specialtyOf } from '@/modules/specialties/specialties'
import { doneId, helps, paceOf, type Block, type Pace } from './plan'

const now = () => new Date().toISOString()
/** Copia sin la envoltura reactiva de Vue: IndexedDB no sabe guardarla. */
const raw = <T>(x: T): T => JSON.parse(JSON.stringify(x))

export const listEvents = () => db.events.toArray()
export const doneBlocks = async () => new Set((await db.eventDone.toCollection().primaryKeys()) as string[])

export const saveEvents = (rows: EventRow[]) => db.events.bulkPut(raw(rows))
export async function deleteEvent(uid: string) {
  await db.transaction('rw', db.events, db.tombstones, async () => {
    await db.events.delete(uid)
    await bury('events', uid)
  })
}
export async function skipDay(uid: string, day: string) {
  const e = await db.events.get(uid)
  if (!e) return
  if (!e.weekdays.length) return deleteEvent(uid)
  await db.events.put({ ...e, skip: [...(e.skip ?? []), day], updatedAt: now() })
}
export async function toggleBlock(uid: string, day: string, done: boolean) {
  const id = doneId(uid, day)
  if (done) return void (await db.eventDone.put({ id, at: now() }))
  await db.transaction('rw', db.eventDone, db.tombstones, async () => {
    await db.eventDone.delete(id)
    await bury('eventDone', id)
  })
}
export const saveGoals = (rows: GoalRow[]) => db.goals.bulkPut(raw(rows))
export async function deleteGoal(uid: string) {
  await db.transaction('rw', db.goals, db.tombstones, async () => {
    await db.goals.delete(uid)
    await bury('goals', uid)
  })
}

/** Guarda un plan nuevo en lugar del anterior del mismo curso o especialización. */
export async function savePlan(event: EventRow, goals: GoalRow[]) {
  await db.transaction('rw', db.events, db.goals, db.tombstones, async () => {
    const keep = new Set(goals.map((g) => g.uid))
    for (const uid of (await db.goals.toCollection().primaryKeys()) as string[]) {
      if (!uid.startsWith(`${event.uid}-`) || keep.has(uid)) continue
      await db.goals.delete(uid)
      await bury('goals', uid)
    }
    await db.events.put(raw(event))
    await db.goals.bulkPut(raw(goals))
  })
}
export const freshUid = newUid

// Tiempo de lectura: ritmo de estudio, con pausas para pensar. Se calcula una vez por libro.
const CHARS_PER_MINUTE = 900
const cache = new Map<string, Map<number, number>>()
function chars(v: unknown): number {
  if (typeof v === 'string') return v.length
  if (Array.isArray(v)) return v.reduce<number>((n, x) => n + chars(x), 0)
  if (v && typeof v === 'object') return Object.entries(v).reduce((n, [k, x]) => n + (k === 'keyTerms' || k === 'exercises' || k === 'bookSlug' ? 0 : chars(x)), 0)
  return 0
}
export const readingMinutes = (chapter: unknown) => Math.max(3, Math.round(chars(chapter) / CHARS_PER_MINUTE))
async function minutesOf(book: string): Promise<Map<number, number>> {
  const version = (await db.books.get(book))?.version
  const k = `${book}@${version}`
  let m = cache.get(k)
  if (!m) {
    m = new Map((await db.chapters.where('bookSlug').equals(book).toArray()).map((c) => [c.number, readingMinutes(c)]))
    if (version !== undefined) cache.set(k, m)
  }
  return m
}

export interface LevelLoad {
  n: number
  title: string
  /** Minutos que faltan. */
  minutes: number
}
/** Lo que falta de cada nivel de un idioma o de una especialización. */
export async function levelLoads(kind: 'idioma' | 'ruta', ref: string): Promise<LevelLoad[]> {
  if (kind === 'idioma') {
    const course = courseById(ref)
    if (!course) return []
    const done = await lessonsDone(ref)
    return partsOf(course).map((p, i) => ({ n: i + 1, title: p.title, minutes: p.steps.reduce((n, x) => n + (done.has(x.id) ? 0 : x.minutes), 0) }))
  }
  const read = await readSet()
  return Promise.all(
    pathOf(ref, await getCurriculum()).map(async (l, i) => {
      let minutes = 0
      for (const r of l.readings) {
        const by = await minutesOf(r.book)
        for (const n of chaptersOf([...by.keys()].sort((a, b) => a - b), r)) if (!read.has(key(r.book, n))) minutes += by.get(n)!
      }
      return { n: i + 1, title: l.title, minutes }
    }),
  )
}
async function remainingOf(g: GoalRow): Promise<number | null> {
  if (!g.ref || g.kind === 'libre') return null
  if (g.kind === 'libro') {
    const minutes = await minutesOf(g.ref)
    // Un libro que ya no está no se puede medir: la meta se marca a mano.
    if (!minutes.size) return null
    const read = await readSet()
    return [...minutes].reduce((n, [ch, min]) => n + (read.has(key(g.ref!, ch)) ? 0 : min), 0)
  }
  const loads = await levelLoads(g.kind, g.ref)
  return loads.filter((l) => !g.level || l.n <= g.level).reduce((n, l) => n + l.minutes, 0)
}

export interface GoalState {
  goal: GoalRow
  /** null: meta sin medida, se marca a mano. */
  remaining: number | null
  pace: Pace | null
  done: boolean
}
const areaOf = (book: string) => specialtyOf(book)?.id
export async function goalStates(date = new Date()): Promise<GoalState[]> {
  const [goals, events, done] = await Promise.all([db.goals.toArray(), listEvents(), doneBlocks()])
  const today = dayOf(date)
  const states = await Promise.all(
    goals.map(async (goal) => {
      const remaining = await remainingOf(goal)
      const pace = remaining === null ? null : paceOf(remaining, events.filter((e) => helps(e, goal, areaOf)), today, goal.day, done)
      return { goal, remaining, pace, done: !!goal.doneAt || remaining === 0 }
    }),
  )
  return states.sort((a, b) => a.goal.day.localeCompare(b.goal.day))
}

export interface Task {
  to: string
  text: string
}
/** Qué hacer en un bloque: lo que elegiste o, si no, lo que sigue. */
export async function taskOf({ event: e }: Block): Promise<Task | null> {
  if (!e.ref || e.kind === 'libre') return null
  if (e.kind === 'idioma') {
    const course = courseById(e.ref)
    if (!course) return null
    const s = await courseState(course)
    return { to: `/idiomas/${e.ref}`, text: [s.nextClass ? `Hablar: ${s.nextClass.title}` : 'Hablar sin parar', s.nextNovel && `novela: ${s.nextNovel.title}`, s.nextChapter && `manhwa: ${s.nextChapter.title}`].filter(Boolean).join(', ') }
  }
  const read = await readSet()
  const readings = e.kind === 'libro' ? [{ book: e.ref }] : pathOf(e.ref, await getCurriculum()).flatMap((l) => l.readings)
  if (e.kind === 'libro' && e.chapter !== undefined) {
    const c = await db.chapters.get([e.ref, e.chapter])
    if (c) return { to: `/libro/${e.ref}/${c.number}`, text: c.title }
  }
  if (e.kind === 'libro' && !(await db.books.get(e.ref))) return null
  for (const r of readings) {
    const c = chaptersOf(await listChapters(r.book), r).find((x) => !read.has(key(r.book, x.number)))
    if (c) return { to: `/libro/${r.book}/${c.number}`, text: c.title }
  }
  return { to: e.kind === 'libro' ? `/libro/${e.ref}` : `/especializacion/${e.ref}`, text: 'Ya lo leíste todo: toca repasar' }
}

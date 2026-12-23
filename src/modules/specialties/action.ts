import { db } from '@/db/database'
import { specialtyOf } from './specialties'
import { getCurriculum, listChapters, missionId } from '@/db/queries'

export const dayOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  h = Math.imul(h ^ (h >>> 15), 2246822507)
  return (h ^ (h >>> 13)) >>> 0
}

/** Elige una acción para el día. Con los mismos candidatos sale siempre la misma, en cualquier dispositivo. */
export function pickOfDay(ids: string[], day: string): string | null {
  let best: string | null = null
  let low = Infinity
  for (const id of ids) {
    const h = hash(`${day}|${id}`)
    if (h < low) {
      low = h
      best = id
    }
  }
  return best
}

export interface DayAction {
  bookSlug: string
  book: string
  chapter: number
  idea: number
  level: number
  title: string
  life: string
  done: boolean
}

/**
 * La acción de hoy sale de los capítulos leídos antes de hoy, para que no cambie mientras lees.
 * Si no hay ninguno, sale del primer capítulo de la ruta que no estaba leído al empezar el día.
 * Las que cumpliste otros días no se repiten; la que cumpliste hoy sigue a la vista.
 */
export async function actionOfDay(now = new Date()): Promise<DayAction | null> {
  const day = dayOf(now)
  const [read, missions] = await Promise.all([db.progress.toArray(), db.missions.toArray()])
  const doneBefore = new Set(missions.filter((m) => dayOf(new Date(m.doneAt)) < day).map((m) => m.id))
  const doneToday = new Set(missions.filter((m) => dayOf(new Date(m.doneAt)) >= day).map((m) => m.id))

  const candidates = async (keys: [string, number][]) =>
    (await db.chapters.bulkGet(keys)).flatMap((c) => (c ? c.ideas.map((_, i) => missionId(c.bookSlug, c.number, i)) : [])).filter((id) => !doneBefore.has(id))

  const before = read.filter((r) => !specialtyOf(r.bookSlug)?.adult && dayOf(new Date(r.readAt)) < day)
  let ids = await candidates(before.map((r) => [r.bookSlug, r.chapter]))
  if (!ids.length) {
    const known = new Set(before.map((r) => `${r.bookSlug}#${r.chapter}`))
    for (const slug of (await getCurriculum())?.levels.flatMap((l) => l.books) ?? []) {
      if (specialtyOf(slug)?.adult) continue
      const next = (await listChapters(slug)).filter((c) => !known.has(`${slug}#${c.number}`))
      for (const c of next) if (!ids.length) ids = await candidates([[slug, c.number]])
      if (ids.length) break
    }
  }
  const id = pickOfDay(ids, day)
  if (!id) return null
  const [bookSlug, chapter, idea] = id.split('#')
  const [ch, book] = await Promise.all([db.chapters.get([bookSlug, Number(chapter)]), db.books.get(bookSlug)])
  const it = ch?.ideas[Number(idea)]
  if (!it || !book) return null
  return { bookSlug, book: book.title, chapter: Number(chapter), idea: Number(idea), level: book.level, title: it.title, life: it.life, done: doneToday.has(id) }
}

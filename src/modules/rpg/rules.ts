// Reglas del personaje. Todo se deriva de los registros guardados (capítulos leídos, posiciones, misiones),
// nunca de contadores sueltos: así la mezcla entre dispositivos no puede descuadrar la experiencia.

export const XP = { page: 5, chapter: 50, book: 500, mission: 120, lesson: 100, guess: 40, win: 30 }

export interface GameResult {
  kind: 'lesson' | 'guess' | 'match'
  result: string
  difficulty: number
}
/** Experiencia ganada en el apartado de juegos. */
export const gameXp = (records: GameResult[]) =>
  records.reduce((s, r) => s + (r.kind === 'lesson' ? XP.lesson : r.kind === 'guess' ? XP.guess : r.result === 'win' ? XP.win * r.difficulty : 0), 0)

export const xpForLevel = (n: number) => Math.round(100 * Math.pow(n, 1.5))

export function levelFromXp(xp: number) {
  let level = 1
  let rest = xp
  while (rest >= xpForLevel(level)) {
    rest -= xpForLevel(level)
    level++
  }
  return { level, into: rest, need: xpForLevel(level) }
}

export const TITLES: readonly [number, string][] = [
  [1, 'Aprendiz'],
  [5, 'Táctico'],
  [10, 'Estratega'],
  [16, 'Negociador'],
  [23, 'Líder técnico'],
  [31, 'Gran estratega'],
]
export const titleFor = (level: number) => [...TITLES].reverse().find(([l]) => level >= l)![1]

/** Misiones de una rama necesarias para la tercera estrella. */
export const MISSIONS_FOR_MASTERY = 5

export function starsFor(booksDone: number, booksTotal: number, missions: number) {
  if (booksTotal === 0) return 0
  if (booksDone >= booksTotal) return missions >= MISSIONS_FOR_MASTERY ? 3 : 2
  return booksDone * 2 >= booksTotal ? 1 : 0
}

const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`

/**
 * Días de estudio encadenados hasta hoy o ayer (hora local). Cada semana, de lunes a domingo, perdona un día libre:
 * castigar una sola falta hace abandonar. El día libre no suma, solo no rompe.
 */
export function streakDays(dates: string[], now = new Date()) {
  const days = new Set(dates.map((s) => dayKey(new Date(s))))
  const cur = new Date(now)
  if (!days.has(dayKey(cur))) cur.setDate(cur.getDate() - 1)
  let n = 0
  const rested = new Set<string>()
  for (;;) {
    if (days.has(dayKey(cur))) n++
    else {
      const monday = new Date(cur)
      monday.setDate(cur.getDate() - ((cur.getDay() + 6) % 7))
      const week = dayKey(monday)
      if (rested.has(week)) return n
      rested.add(week)
    }
    cur.setDate(cur.getDate() - 1)
  }
}

export interface CharacterInput {
  books: { slug: string; level: number; chapterCount: number }[]
  levels: { level: number; title: string; outcomes: string[]; books: string[] }[]
  read: { bookSlug: string; chapter: number; readAt: string }[]
  positions: { bookSlug: string; chapter: number; maxRatio: number; pagesEq: number; updatedAt: string }[]
  missions: { level: number; doneAt: string }[]
  games?: (GameResult & { at: string; game?: string })[]
  /** Otras fechas con estudio: repasos y bloques del calendario. Cuentan para la racha. */
  study?: string[]
}

export interface Branch {
  level: number
  title: string
  skills: string[]
  booksDone: number
  booksTotal: number
  missions: number
  stars: number
}

export interface Character {
  xp: number
  level: number
  into: number
  need: number
  title: string
  stats: { pages: number; chapters: number; books: number; missions: number; gameXp: number }
  branches: Branch[]
  streak: number
  /** Fechas con cualquier estudio, para la misión de la semana. */
  dates: string[]
}

export function computeCharacter(input: CharacterInput, now = new Date()): Character {
  const pages = input.positions.reduce((s, p) => s + Math.round(Math.min(1, p.maxRatio) * p.pagesEq), 0)
  const readByBook = new Map<string, number>()
  for (const r of input.read) readByBook.set(r.bookSlug, (readByBook.get(r.bookSlug) ?? 0) + 1)
  const done = new Set(input.books.filter((b) => b.chapterCount > 0 && (readByBook.get(b.slug) ?? 0) >= b.chapterCount).map((b) => b.slug))
  const stats = { pages, chapters: input.read.length, books: done.size, missions: input.missions.length, gameXp: gameXp(input.games ?? []) }
  const xp = stats.pages * XP.page + stats.chapters * XP.chapter + stats.books * XP.book + stats.missions * XP.mission + stats.gameXp
  const lv = levelFromXp(xp)
  const known = new Set(input.books.map((b) => b.slug))

  const branches = input.levels.map((l) => {
    const available = l.books.filter((s) => known.has(s))
    const booksDone = available.filter((s) => done.has(s)).length
    const missions = input.missions.filter((m) => m.level === l.level).length
    return {
      level: l.level,
      title: l.title,
      skills: l.outcomes,
      booksDone,
      booksTotal: available.length,
      missions,
      stars: starsFor(booksDone, available.length, missions),
    }
  })

  // El premio de la mesa no es estudio: no cuenta como día.
  const dates = [...input.read.map((r) => r.readAt), ...input.positions.map((p) => p.updatedAt), ...input.missions.map((m) => m.doneAt), ...(input.games ?? []).filter((g) => g.game !== 'mesa').map((g) => g.at), ...(input.study ?? [])]
  return { xp, ...lv, title: titleFor(lv.level), stats, branches, streak: streakDays(dates, now), dates }
}

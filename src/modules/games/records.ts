import { db, newUid, type CourseGameId, type GameId, type GameRecordRow, type GymId } from '@/db/database'

const now = () => new Date().toISOString()

/** Lección terminada (una vez por lección). */
export async function recordLesson(game: GameId | GymId | CourseGameId, lessonId: string) {
  const id = `${game}:lesson:${lessonId}`
  if (await db.gameRecords.get(id)) return
  await db.gameRecords.put({ id, game, kind: 'lesson', ref: lessonId, result: 'done', difficulty: 0, at: now() })
}

/** Jugada acertada en una pausa (una vez por pausa). Devuelve true si es la primera vez. */
export async function recordGuess(game: GameId | GymId, lessonId: string, step: number) {
  const id = `${game}:guess:${lessonId}:${step}`
  if (await db.gameRecords.get(id)) return false
  await db.gameRecords.put({ id, game, kind: 'guess', ref: `${lessonId}:${step}`, result: 'done', difficulty: 0, at: now() })
  return true
}

export async function recordMatch(game: GameId | CourseGameId, result: 'win' | 'loss' | 'draw', difficulty: number, level: number, ref = '') {
  await db.gameRecords.put({ id: `${game}:match:${newUid()}`, game, kind: 'match', ref, result, difficulty, at: now(), data: { level } })
}

export interface GameStats {
  lessonsDone: Set<string>
  guesses: Set<string>
  /** Por dificultad 1–4: victorias, derrotas, tablas. */
  byLevel: Record<number, { win: number; loss: number; draw: number }>
}

export function statsOf(rows: GameRecordRow[]): GameStats {
  const s: GameStats = { lessonsDone: new Set(), guesses: new Set(), byLevel: {} }
  for (const r of rows) {
    if (r.kind === 'lesson') s.lessonsDone.add(r.ref)
    else if (r.kind === 'guess') s.guesses.add(r.ref)
    else if (r.result !== 'done') {
      const b = (s.byLevel[r.difficulty] ??= { win: 0, loss: 0, draw: 0 })
      b[r.result]++
    }
  }
  return s
}

export const gameRows = (game: GameId) => db.gameRecords.where('game').equals(game).toArray()

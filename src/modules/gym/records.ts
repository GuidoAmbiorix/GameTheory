import { db, newUid, type GameRecordRow, type GymId } from '@/db/database'

export interface GymResult {
  /** 'done' = medida sin ganar ni perder (no da XP). */
  result: 'win' | 'loss' | 'draw' | 'done'
  score?: number
  data?: Record<string, number>
  ref?: string
}
export async function recordGym(game: GymId, level: number, r: GymResult) {
  await db.gameRecords.put({
    id: `${game}:match:${newUid()}`, game, kind: 'match', ref: r.ref ?? '', result: r.result, difficulty: level, at: new Date().toISOString(),
    ...(r.score !== undefined && { score: r.score }), ...(r.data && { data: r.data }),
  })
}
/** Registros de un ejercicio, del más antiguo al más nuevo. */
export const gymRows = async (game: GymId): Promise<GameRecordRow[]> =>
  (await db.gameRecords.where('game').equals(game).toArray()).sort((a, b) => a.at.localeCompare(b.at))

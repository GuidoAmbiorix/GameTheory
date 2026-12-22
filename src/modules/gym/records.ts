import { db, newUid, type GameRecordRow, type GymId } from '@/db/database'

export interface GymResult {
  /** 0 = no superado; 1–3 = superado. Sin estrellas es una medida y no da XP. */
  stars?: number
  score?: number
  data?: Record<string, number>
  ref?: string
}
export async function recordGym(game: GymId, r: GymResult, level = 0, track = 0, tier = 0) {
  await db.gameRecords.put({
    id: `${game}:match:${newUid()}`, game, kind: 'match', ref: r.ref ?? '', at: new Date().toISOString(),
    result: r.stars === undefined ? 'done' : r.stars > 0 ? 'win' : 'loss', difficulty: tier,
    ...(r.score !== undefined && { score: r.score }),
    data: { ...r.data, ...(r.stars !== undefined && { stars: r.stars, level, track }) },
  })
}
/** Registros de un ejercicio, del más antiguo al más nuevo. */
export const gymRows = async (game: GymId): Promise<GameRecordRow[]> =>
  (await db.gameRecords.where('game').equals(game).toArray()).sort((a, b) => a.at.localeCompare(b.at))

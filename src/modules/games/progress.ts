import type { GameRecordRow } from '@/db/database'

/** Dificultad 1–4 (la que da XP) equivalente a un nivel de una escalera de `count`. */
export const tierOf = (level: number, count: number) => Math.min(4, Math.max(1, Math.ceil((level / count) * 4)))

export interface Progress {
  /** Mejor marca por nivel, de 1 a 3. */
  stars: Map<number, number>
  /** Último nivel abierto. */
  open: number
  total: number
}

/**
 * Estrellas por nivel. En el gimnasio cada ronda trae las suyas (`data.stars`);
 * contra la máquina cada victoria en el nivel suma una, hasta tres.
 */
export function progressOf(rows: GameRecordRow[], count: number, track = 0): Progress {
  const stars = new Map<number, number>()
  for (const r of rows) {
    const level = r.data?.level
    if (r.kind !== 'match' || !level || (r.data?.track ?? 0) !== track) continue
    const before = stars.get(level) ?? 0
    const now = r.data?.stars !== undefined ? Math.max(before, r.data.stars) : before + (r.result === 'win' ? 1 : 0)
    if (now > 0) stars.set(level, Math.min(3, now))
  }
  let open = 1
  while (open < count && stars.has(open)) open++
  return { stars, open, total: [...stars.values()].reduce((a, b) => a + b, 0) }
}

import type { ReviewRow } from '@/db/database'
import { addDays } from '@/modules/shared/day'

// Repaso espaciado por escalones: cada acierto aleja la letra; un fallo la devuelve al principio.
export const STEPS = [0, 1, 3, 7, 14, 30, 60, 120]
export type Grade = 'no' | 'bien'

export function grade(row: ReviewRow | undefined, id: string, g: Grade, now: Date, today: string): ReviewRow {
  const box = g === 'no' ? 0 : Math.min(STEPS.length - 1, (row?.box ?? 0) + 1)
  return { id, box, due: addDays(today, STEPS[box]), since: row?.since ?? today, at: now.toISOString() }
}

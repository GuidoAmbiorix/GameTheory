import type { TeamRow } from './types'
import { addDays, dayOf, mondayOf } from '@/modules/shared/day'

/** Parte de lo prometido que la mesa debe cumplir, y cuántas personas hacen falta para que sea de equipo. */
export const TEAM_SHARE = 0.8
export const TEAM_MIN = 2

/** Días distintos con estudio en la semana de ese lunes. */
export const studyDays = (dates: string[], week: string) => {
  const end = addDays(week, 6)
  return new Set(dates.map((d) => dayOf(new Date(d))).filter((d) => d >= week && d <= end)).size
}
export const weekOf = (now: Date) => mondayOf(dayOf(now))

export interface TeamState {
  promised: number
  done: number
  /** Días que hay que juntar entre todos. */
  target: number
  won: boolean
}
/** Lo que pasa de tu promesa no cuenta: nadie puede ganar la misión por los demás. */
export function teamState(rows: TeamRow[]): TeamState {
  const promised = rows.reduce((n, r) => n + r.promise, 0)
  const done = rows.reduce((n, r) => n + Math.min(r.days, r.promise), 0)
  const target = Math.ceil(promised * TEAM_SHARE)
  return { promised, done, target, won: rows.length >= TEAM_MIN && done >= target }
}
/** El premio es de quien cumplió su parte. */
export const earned = (rows: TeamRow[], seat: number) => teamState(rows).won && rows.some((r) => r.seat === seat && r.days >= r.promise)

export function median(xs: number[]): number {
  if (!xs.length) return 0
  const s = [...xs].sort((a, b) => a - b)
  const m = s.length >> 1
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}
export const mean = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : 0)

/** Escalera 2 abajo / 1 arriba: converge cerca del 71 % de aciertos. */
export interface Stair {
  value: number
  streak: number
}
export function stepStair(s: Stair, ok: boolean, min: number, max: number): Stair {
  if (!ok) return { value: Math.min(max, s.value * 1.4), streak: 0 }
  if (s.streak + 1 < 2) return { value: s.value, streak: s.streak + 1 }
  return { value: Math.max(min, s.value * 0.72), streak: 0 }
}

/** Umbral que cuenta como lapso en la prueba breve de vigilancia (Basner et al., 2011). */
export const LAPSE_MS = 355
export function summarizeReactions(rts: number[], falseStarts: number) {
  return { median: Math.round(median(rts)), lapses: rts.filter((r) => r >= LAPSE_MS).length, falseStarts, n: rts.length }
}

/** Compara la reacción mediana de los días con y sin una condición. Pide al menos 3 días por grupo. */
export function compareDays<T>(rows: T[], value: (r: T) => number, cond: (r: T) => boolean) {
  const yes = rows.filter(cond).map(value)
  const no = rows.filter((r) => !cond(r)).map(value)
  return yes.length >= 3 && no.length >= 3 ? { yes: Math.round(mean(yes)), no: Math.round(mean(no)), nYes: yes.length, nNo: no.length } : null
}

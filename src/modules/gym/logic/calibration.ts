import { QUESTIONS } from './questions'

export const LEVELS = [50, 60, 70, 80, 90, 100]
export interface Answer {
  id: string
  conf: number
  ok: boolean
}
/** Brier: 0 es perfecto; decir siempre 50 % da 0,25. */
export const brier = (xs: Answer[]) => (xs.length ? xs.reduce((s, x) => s + (x.conf / 100 - (x.ok ? 1 : 0)) ** 2, 0) / xs.length : 0)

export function toData(xs: Answer[]): Record<string, number> {
  const d: Record<string, number> = {}
  for (const x of xs) {
    d[`n${x.conf}`] = (d[`n${x.conf}`] ?? 0) + 1
    if (x.ok) d[`c${x.conf}`] = (d[`c${x.conf}`] ?? 0) + 1
  }
  return d
}
/** Por cada confianza: cuántas veces la dijiste y qué porcentaje acertaste. */
export function table(datas: Record<string, number>[]) {
  return LEVELS.map((conf) => {
    const n = datas.reduce((s, d) => s + (d[`n${conf}`] ?? 0), 0)
    const c = datas.reduce((s, d) => s + (d[`c${conf}`] ?? 0), 0)
    return { conf, n, hit: n ? Math.round((c / n) * 100) : null }
  }).filter((r) => r.n > 0)
}

/** Elige las menos vistas primero. `seen` lleva los ids ya respondidos (con repeticiones). */
export function pickQuestions(seen: string[], n = 10, rnd: () => number = Math.random) {
  const count = new Map<string, number>()
  for (const id of seen) count.set(id, (count.get(id) ?? 0) + 1)
  return QUESTIONS.map((q) => ({ q, k: (count.get(q.id) ?? 0) + rnd() * 0.99 }))
    .sort((a, b) => a.k - b.k)
    .slice(0, n)
    .map((x) => x.q)
}

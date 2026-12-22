// Dilema del prisionero repetido contra una estrategia oculta. Cada estrategia es un autómata pequeño:
// eso permite calcular la mejor respuesta exacta y la probabilidad de cada estrategia según lo visto.
export type Act = 'C' | 'D'
export interface Strategy {
  id: string
  name: string
  text: string
  start: number
  /** Probabilidad de cooperar en cada estado. */
  coop: number[]
  next: (state: number, mine: Act, theirs: Act) => number
}
export interface Round {
  mine: Act
  theirs: Act
}

export const PAY: Record<Act, Record<Act, number>> = { C: { C: 3, D: 0 }, D: { C: 5, D: 1 } }

const last = (_s: number, mine: Act) => (mine === 'C' ? 0 : 1)
export const STRATEGIES: Strategy[] = [
  { id: 'santa', name: 'Siempre coopera', text: 'Coopera pase lo que pase.', start: 0, coop: [1], next: () => 0 },
  { id: 'traidora', name: 'Siempre traiciona', text: 'Traiciona pase lo que pase.', start: 0, coop: [0], next: () => 0 },
  { id: 'espejo', name: 'Ojo por ojo', text: 'Empieza cooperando y luego copia tu jugada anterior.', start: 0, coop: [1, 0], next: last },
  { id: 'rencor', name: 'Rencorosa', text: 'Coopera hasta tu primera traición; después no perdona.', start: 0, coop: [1, 0], next: (s, mine) => (s === 1 || mine === 'D' ? 1 : 0) },
  { id: 'azar', name: 'Al azar', text: 'Lanza una moneda en cada ronda.', start: 0, coop: [0.5], next: () => 0 },
  { id: 'paciente', name: 'Ojo por dos ojos', text: 'Solo castiga dos traiciones seguidas.', start: 0, coop: [1, 1, 0], next: (s, mine) => (mine === 'D' ? Math.min(2, s + 1) : 0) },
  { id: 'recelosa', name: 'Recelosa', text: 'Empieza traicionando y luego copia tu jugada anterior.', start: 1, coop: [1, 0], next: last },
  { id: 'pavlov', name: 'Gana-sigue, pierde-cambia', text: 'Coopera si en la ronda anterior ambos hicieron lo mismo.', start: 0, coop: [1, 0], next: (_s, mine, theirs) => (mine === theirs ? 0 : 1) },
]
export const POOL = [3, 5, 8, 8]
export const NOISE = [0, 0, 0, 0.05]

export const coopProb = (s: Strategy, state: number, noise: number) => s.coop[state] * (1 - noise) + (1 - s.coop[state]) * noise

export function stateAfter(s: Strategy, rounds: Round[]) {
  return rounds.reduce((st, r) => s.next(st, r.mine, r.theirs), s.start)
}
export function reply(s: Strategy, rounds: Round[], noise: number, rnd: () => number = Math.random): Act {
  return rnd() < coopProb(s, stateAfter(s, rounds), noise) ? 'C' : 'D'
}
export const score = (rounds: Round[]) => rounds.reduce((t, r) => t + PAY[r.mine][r.theirs], 0)

/** Puntos esperados de la mejor respuesta durante n rondas, conociendo la estrategia. */
export function bestScore(s: Strategy, n: number, noise: number): number {
  let v = s.coop.map(() => 0)
  for (let k = 0; k < n; k++) {
    v = s.coop.map((_, st) => {
      const p = coopProb(s, st, noise)
      const q = (mine: Act) => p * (PAY[mine].C + v[s.next(st, mine, 'C')]) + (1 - p) * (PAY[mine].D + v[s.next(st, mine, 'D')])
      return Math.max(q('C'), q('D'))
    })
  }
  return v[s.start]
}

/** Bayes: probabilidad de cada estrategia de la lista después de lo visto, partiendo de probabilidades iguales. */
export function posterior(pool: Strategy[], rounds: Round[], noise: number) {
  const like = pool.map((s) => {
    let st = s.start
    let p = 1
    for (const r of rounds) {
      const c = coopProb(s, st, noise)
      p *= r.theirs === 'C' ? c : 1 - c
      st = s.next(st, r.mine, r.theirs)
    }
    return p
  })
  const t = like.reduce((a, b) => a + b, 0)
  return pool.map((s, i) => ({ s, p: t ? like[i] / t : 0 })).sort((a, b) => b.p - a.p)
}

import { legalMoves, nimSum, winningMove, type NimMove, type NimState } from './rules'

export const NIM_LEVELS = 10
/** Por nivel: cuántos montones, de hasta cuántas fichas, y con qué frecuencia la máquina juega al azar. */
export const nimLevel = (k: number) => ({
  heaps: [2, 3, 3, 3, 4, 4, 4, 5, 5, 5][k - 1],
  max: [4, 4, 5, 7, 5, 7, 9, 7, 9, 12][k - 1],
  mistake: [0.7, 0.6, 0.5, 0.4, 0.3, 0.2, 0.12, 0.05, 0, 0][k - 1],
})

/** Reparte montones con victoria posible para quien juega contra la máquina, empiece quien empiece. */
export function deal(k: number, humanFirst: boolean, rnd: () => number = Math.random): number[] {
  const { heaps, max } = nimLevel(k)
  for (;;) {
    const h = Array.from({ length: heaps }, () => 1 + Math.floor(rnd() * max))
    if ((nimSum(h) !== 0) === humanFirst) return h
  }
}

/**
 * Juega la solución exacta salvo cuando «se equivoca» a propósito.
 * Desde una posición P no hay jugada ganadora: quita una ficha del montón mayor para alargar la partida
 * y darle al rival más oportunidades de fallar.
 */
export function aiMove(s: NimState, mistake: number, rnd: () => number = Math.random): NimMove {
  const moves = legalMoves(s)
  if (rnd() < mistake) return moves[Math.floor(rnd() * moves.length)]
  const best = winningMove(s)
  if (best) return best
  const heap = s.heaps.indexOf(Math.max(...s.heaps))
  return { heap, take: 1 }
}

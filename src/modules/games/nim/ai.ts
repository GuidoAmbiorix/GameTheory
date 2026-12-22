import { legalMoves, winningMove, type NimMove, type NimState } from './rules'

/** Probabilidad de jugar al azar en vez de la jugada óptima, por dificultad 1–4. */
export const MISTAKE = [0.6, 0.35, 0.1, 0] as const

/**
 * Juega la solución exacta salvo cuando «se equivoca» a propósito.
 * Desde una posición P no hay jugada ganadora: quita una ficha del montón mayor para alargar la partida
 * y darle al rival más oportunidades de fallar.
 */
export function aiMove(s: NimState, difficulty: number, rnd: () => number = Math.random): NimMove {
  const moves = legalMoves(s)
  if (rnd() < MISTAKE[difficulty - 1]) return moves[Math.floor(rnd() * moves.length)]
  const best = winningMove(s)
  if (best) return best
  const heap = s.heaps.indexOf(Math.max(...s.heaps))
  return { heap, take: 1 }
}

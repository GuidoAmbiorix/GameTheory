// Medidas exactas sobre tableros pequeños de Hex.
import { bestMove } from '../mcts'
import { connected, neighbors, type HexColor, type HexState } from '../rules'
import type { Rnd } from '@/modules/school/types'

export const other = (c: HexColor): HexColor => (c === 1 ? 2 : 1)

/** Piedras que le faltan a un color para unir sus lados si el rival no jugara más; Infinity si está cortado. */
export function missing(cells: ArrayLike<number>, n: number, color: HexColor) {
  const cost = (i: number) => (cells[i] === color ? 0 : cells[i] === 0 ? 1 : Infinity)
  const d = new Array(n * n).fill(Infinity)
  const start = Array.from({ length: n }, (_, k) => (color === 1 ? k : k * n))
  for (const i of start) d[i] = cost(i)
  const open = start.filter((i) => d[i] < Infinity)
  while (open.length) {
    open.sort((a, b) => d[b] - d[a])
    const i = open.pop()!
    for (const j of neighbors(i, n)) {
      const v = d[i] + cost(j)
      if (v < d[j]) { d[j] = v; open.push(j) }
    }
  }
  return Math.min(...Array.from({ length: n }, (_, k) => d[color === 1 ? (n - 1) * n + k : k * n + n - 1]))
}

/** Desplazamientos (fila, columna) de los seis puentes. */
export const BRIDGES: [number, number][] = [[2, -1], [-2, 1], [1, 1], [-1, -1], [1, -2], [-1, 2]]
export const shared = (a: number, b: number, n: number) => neighbors(a, n).filter((x) => neighbors(b, n).includes(x))

/** Jugadas que ganan contra cualquier defensa. Exacto; pensado para 10 casillas libres o menos. */
export function winners(s: HexState): number[] {
  const { n } = s
  const cells = Int8Array.from(s.cells)
  const memo = new Map<string, boolean>()
  const wins = (turn: HexColor): boolean => {
    const key = cells.join('')
    const m = memo.get(key)
    if (m !== undefined) return m
    let r = false
    for (let i = 0; i < cells.length && !r; i++) if (!cells[i]) {
      cells[i] = turn
      r = connected(cells, n, turn) || !wins(other(turn))
      cells[i] = 0
    }
    memo.set(key, r)
    return r
  }
  const out: number[] = []
  for (let i = 0; i < cells.length; i++) if (!cells[i]) {
    cells[i] = s.turn
    if (connected(cells, n, s.turn) || !wins(other(s.turn))) out.push(i)
    cells[i] = 0
  }
  return out
}

/** Partida rápida entre máquinas, detenida cuando quedan `left` casillas libres; null si alguien ganó antes. */
export function midgame(n: number, left: number, rnd: Rnd): HexState | null {
  const cells = Array(n * n).fill(0)
  let turn: HexColor = 1
  for (let k = n * n; k > left; k--) {
    cells[bestMove(cells, n, turn, 30, rnd)] = turn
    if (connected(cells, n, turn)) return null
    turn = other(turn)
  }
  return { n, cells, turn }
}

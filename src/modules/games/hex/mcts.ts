// Búsqueda de árbol Monte Carlo (UCT) para Hex.
// Cada simulación llena el tablero al azar y mira quién quedó conectado: en Hex un tablero lleno siempre tiene
// un ganador, así que basta una comprobación por simulación. Las victorias se cuentan desde el punto de vista
// de quien hizo la jugada que llevó a cada nodo.
import { connected, type HexColor } from './rules'

export const HEX_LEVELS = 10
/** Por nivel: lado del tablero y partidas que simula la máquina antes de mover. */
export const hexLevel = (k: number) => ({
  size: [5, 5, 6, 7, 7, 8, 9, 9, 10, 11][k - 1],
  iterations: [60, 200, 400, 800, 2000, 3500, 6000, 12000, 18000, 25000][k - 1],
})

interface Node {
  move: number
  /** Color que hizo `move`. */
  by: HexColor
  parent: Node | null
  children: Node[]
  untried: number[]
  wins: number
  visits: number
}

const other = (c: HexColor): HexColor => (c === 1 ? 2 : 1)

function shuffle(a: number[], rnd: () => number) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function bestMove(cellsIn: ArrayLike<number>, n: number, turn: HexColor, iterations: number, rnd: () => number = Math.random): number {
  const base = Int8Array.from(cellsIn)
  const empties = () => {
    const out: number[] = []
    for (let i = 0; i < base.length; i++) if (base[i] === 0) out.push(i)
    return out
  }
  const root: Node = { move: -1, by: other(turn), parent: null, children: [], untried: shuffle(empties(), rnd), wins: 0, visits: 0 }

  // Si hay una jugada que gana ya, se juega sin buscar.
  for (const i of root.untried) {
    base[i] = turn
    const wins = connected(base, n, turn)
    base[i] = 0
    if (wins) return i
  }
  // Si el rival gana con una sola casilla, se tapa.
  for (const i of root.untried) {
    base[i] = other(turn)
    const loses = connected(base, n, other(turn))
    base[i] = 0
    if (loses) return i
  }

  const cells = new Int8Array(base.length)
  for (let it = 0; it < iterations; it++) {
    cells.set(base)
    let node = root
    // Selección
    while (node.untried.length === 0 && node.children.length > 0) {
      const logN = Math.log(node.visits)
      let best = node.children[0]
      let bestScore = -Infinity
      for (const ch of node.children) {
        const score = ch.wins / ch.visits + 0.9 * Math.sqrt(logN / ch.visits)
        if (score > bestScore) {
          bestScore = score
          best = ch
        }
      }
      node = best
      cells[node.move] = node.by
    }
    // Expansión
    if (node.untried.length > 0) {
      const move = node.untried.pop()!
      const by = other(node.by)
      cells[move] = by
      const rest: number[] = []
      for (let i = 0; i < cells.length; i++) if (cells[i] === 0) rest.push(i)
      const child: Node = { move, by, parent: node, children: [], untried: shuffle(rest, rnd), wins: 0, visits: 0 }
      node.children.push(child)
      node = child
    }
    // Simulación: llenar el resto alternando colores.
    let color = other(node.by)
    const rest: number[] = []
    for (let i = 0; i < cells.length; i++) if (cells[i] === 0) rest.push(i)
    shuffle(rest, rnd)
    for (const i of rest) {
      cells[i] = color
      color = other(color)
    }
    const redWon = connected(cells, n, 1)
    // Retropropagación
    for (let p: Node | null = node; p; p = p.parent) {
      p.visits++
      if ((p.by === 1) === redWon) p.wins++
    }
  }

  let pick = root.children[0]
  for (const ch of root.children) if (ch.visits > pick.visits) pick = ch
  return pick ? pick.move : root.untried[0]
}

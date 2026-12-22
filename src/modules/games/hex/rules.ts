// Hex en un rombo n×n. Rojo (1) une la fila de arriba con la de abajo; Azul (2) une la columna izquierda
// con la derecha. Celda (r, c) se nombra con letra de columna y número de fila: «c3» = columna c, fila 3.
// Teorema de Hex: con el tablero lleno, exactamente uno de los dos está conectado, así que nunca hay empate.

export type HexColor = 1 | 2
export interface HexState {
  n: number
  cells: number[]
  turn: HexColor
}

const DIRS = [
  [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0],
] as const

export function neighbors(i: number, n: number): number[] {
  const r = Math.floor(i / n)
  const c = i % n
  const out: number[] = []
  for (const [dr, dc] of DIRS) {
    const rr = r + dr
    const cc = c + dc
    if (rr >= 0 && rr < n && cc >= 0 && cc < n) out.push(rr * n + cc)
  }
  return out
}

export function connected(cells: ArrayLike<number>, n: number, color: HexColor): boolean {
  const seen = new Uint8Array(n * n)
  const stack: number[] = []
  for (let k = 0; k < n; k++) {
    const i = color === 1 ? k : k * n
    if (cells[i] === color) {
      seen[i] = 1
      stack.push(i)
    }
  }
  while (stack.length) {
    const i = stack.pop()!
    const r = Math.floor(i / n)
    const c = i % n
    if ((color === 1 && r === n - 1) || (color === 2 && c === n - 1)) return true
    for (const j of neighbors(i, n)) {
      if (!seen[j] && cells[j] === color) {
        seen[j] = 1
        stack.push(j)
      }
    }
  }
  return false
}

export function winner(s: HexState): HexColor | null {
  if (connected(s.cells, s.n, 1)) return 1
  if (connected(s.cells, s.n, 2)) return 2
  return null
}

export const initial = (n: number): HexState => ({ n, cells: Array(n * n).fill(0), turn: 1 })

export const toName = (i: number, n: number) => `${String.fromCharCode(97 + (i % n))}${Math.floor(i / n) + 1}`

export function fromName(name: string, n: number): number {
  const m = /^([a-z])(\d{1,2})$/.exec(name.trim().toLowerCase())
  if (!m) return -1
  const c = m[1].charCodeAt(0) - 97
  const r = Number(m[2]) - 1
  return r >= 0 && r < n && c >= 0 && c < n ? r * n + c : -1
}

export function isLegal(s: HexState, i: number) {
  return i >= 0 && i < s.cells.length && s.cells[i] === 0 && winner(s) === null
}

export function play(s: HexState, i: number): HexState {
  if (!isLegal(s, i)) throw new Error(`Jugada ilegal en ${toName(i, s.n)}`)
  const cells = [...s.cells]
  cells[i] = s.turn
  return { n: s.n, cells, turn: s.turn === 1 ? 2 : 1 }
}

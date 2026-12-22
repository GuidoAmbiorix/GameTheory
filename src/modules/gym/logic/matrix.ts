// Matrices 2×2 sin empates para «Relámpago». Tú eliges fila (0 arriba, 1 abajo); el rival, columna (0 izquierda, 1 derecha).
export type Kind = 'respuesta' | 'dominante' | 'rival' | 'nash'
export const KINDS: Kind[] = ['respuesta', 'dominante', 'rival', 'nash']
export type Grid = [[number, number], [number, number]]

export interface Puzzle {
  kind: Kind
  /** Pagos tuyos y del rival, por [fila][columna]. */
  a: Grid
  b: Grid
  /** Columna que juega el rival (solo en «respuesta»). */
  col?: number
  options: string[]
  answer: number
  why: string
}

const ROWS = ['Arriba', 'Abajo']
const COLS = ['Izquierda', 'Derecha']

export const bestRow = (a: Grid, c: number) => (a[0][c] > a[1][c] ? 0 : 1)
export const bestCol = (b: Grid, r: number) => (b[r][0] > b[r][1] ? 0 : 1)
/** Fila dominante, o null. */
export const dominantRow = (a: Grid) => (bestRow(a, 0) === bestRow(a, 1) ? bestRow(a, 0) : null)
export const dominantCol = (b: Grid) => (bestCol(b, 0) === bestCol(b, 1) ? bestCol(b, 0) : null)
export function nashCells(a: Grid, b: Grid): [number, number][] {
  const out: [number, number][] = []
  for (const r of [0, 1]) for (const c of [0, 1]) if (bestRow(a, c) === r && bestCol(b, r) === c) out.push([r, c])
  return out
}

function randomGames(rnd: () => number): { a: Grid; b: Grid } {
  const v = () => 1 + Math.floor(rnd() * 9)
  for (;;) {
    const a: Grid = [[v(), v()], [v(), v()]]
    const b: Grid = [[v(), v()], [v(), v()]]
    if (a[0][0] !== a[1][0] && a[0][1] !== a[1][1] && b[0][0] !== b[0][1] && b[1][0] !== b[1][1]) return { a, b }
  }
}

export function makePuzzle(kind: Kind, rnd: () => number = Math.random): Puzzle {
  // Primero se sortea la respuesta y luego se busca una matriz que la cumpla: así ninguna opción sale más que otra.
  const pick = (n: number) => Math.floor(rnd() * n)
  if (kind === 'respuesta') {
    const target = pick(2)
    const col = pick(2)
    for (;;) {
      const g = randomGames(rnd)
      if (bestRow(g.a, col) !== target) continue
      return { kind, ...g, col, options: ROWS, answer: target, why: `Con el rival en ${COLS[col]} comparas solo tus pagos de esa columna: ${g.a[0][col]} arriba y ${g.a[1][col]} abajo.` }
    }
  }
  if (kind === 'dominante') {
    const target = pick(3)
    for (;;) {
      const g = randomGames(rnd)
      const d = dominantRow(g.a)
      if ((d ?? 2) !== target) continue
      return { kind, ...g, options: [...ROWS, 'Ninguna'], answer: target, why: d === null ? 'Tu mejor fila cambia según la columna del rival: no hay dominante.' : `${ROWS[d]} te paga más en las dos columnas.` }
    }
  }
  if (kind === 'rival') {
    const target = pick(2)
    for (;;) {
      const g = randomGames(rnd)
      const c = dominantCol(g.b)
      if (c === null || dominantRow(g.a) !== null || bestRow(g.a, c) !== target) continue
      return { kind, ...g, options: ROWS, answer: target, why: `Al rival siempre le conviene ${COLS[c]}. Sabiendo eso, tu mejor respuesta es ${ROWS[target]}.` }
    }
  }
  const target = pick(5)
  for (;;) {
    const g = randomGames(rnd)
    const n = nashCells(g.a, g.b)
    if (n.length > 1) continue
    if ((n.length ? n[0][0] * 2 + n[0][1] : 4) !== target) continue
    const options = ['Arriba · Izq.', 'Arriba · Der.', 'Abajo · Izq.', 'Abajo · Der.', 'Ninguno']
    return { kind, ...g, options, answer: target, why: n.length ? `En ${options[target]} ninguno gana cambiando solo.` : 'En cada casilla alguien prefiere cambiar: solo hay equilibrio en estrategias mixtas.' }
  }
}

/** El nivel usa su tipo de pregunta la mayor parte del tiempo y repasa los anteriores. */
export function puzzleFor(level: number, rnd: () => number = Math.random) {
  const own = rnd() < 0.6
  return makePuzzle(KINDS[own ? level - 1 : Math.floor(rnd() * level)], rnd)
}

export const START_LIMIT = [6000, 8000, 10000, 13000]
/** Tiempo límite siguiente: baja al acertar, sube al fallar. */
export const nextLimit = (ms: number, ok: boolean) => Math.round(Math.min(20000, Math.max(1500, ms * (ok ? 0.9 : 1.2))))

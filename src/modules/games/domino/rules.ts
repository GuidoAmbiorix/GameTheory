// Dominó dominicano por parejas: doble seis, siete fichas cada uno, sin pozo.
export type Tile = [number, number]
export type Seat = 0 | 1 | 2 | 3
export type Side = 'L' | 'R'
/** null = pasar. */
export type DMove = { tile: Tile; side: Side } | null
export interface DState {
  hands: Tile[][]
  /** De izquierda a derecha; cada ficha con su mitad izquierda primero. */
  line: Tile[]
  /** Índice en `line` de la ficha de salida: ancla del dibujo. */
  anchor: number
  turn: Seat
  passes: number
  log: { seat: Seat; move: DMove; ends: [number, number] | null }[]
  /** Números que cada uno demostró no tener. */
  lacks: boolean[][]
  /** La primera mano de la partida sale con el doble seis. */
  must66: boolean
  over: { team: 0 | 1 | null; points: number; how: 'domino' | 'tranque'; capicua: boolean; seat: Seat | null } | null
}

export const ALL: Tile[] = Array.from({ length: 7 }, (_, a) => Array.from({ length: 7 - a }, (_, k): Tile => [a, a + k])).flat()
export const same = (x: Tile, y: Tile) => (x[0] === y[0] && x[1] === y[1]) || (x[0] === y[1] && x[1] === y[0])
export const pips = (h: Tile[]) => h.reduce((s, t) => s + t[0] + t[1], 0)
export const teamOf = (s: number) => (s % 2) as 0 | 1
export const ends = (s: Pick<DState, 'line'>): [number, number] | null => (s.line.length ? [s.line[0][0], s.line[s.line.length - 1][1]] : null)

export function newHand(hands: Tile[][], turn: Seat, must66 = false): DState {
  return { hands, line: [], anchor: 0, turn, passes: 0, log: [], lacks: [0, 1, 2, 3].map(() => new Array(7).fill(false)), must66, over: null }
}
export function dealHands(rnd: () => number = Math.random): Tile[][] {
  const d = [...ALL]
  for (let i = 27; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [d[i], d[j]] = [d[j], d[i]] }
  return [0, 1, 2, 3].map((k) => d.slice(k * 7, k * 7 + 7))
}

/** Jugadas legales; si no hay ninguna, la única es pasar. */
export function legal(s: DState): DMove[] {
  if (s.over) return []
  const hand = s.hands[s.turn]
  const e = ends(s)
  if (!e) {
    const open = s.must66 && hand.some((t) => t[0] === 6 && t[1] === 6) ? hand.filter((t) => t[0] === 6 && t[1] === 6) : hand
    return open.map((tile) => ({ tile, side: 'R' as Side }))
  }
  const out: DMove[] = []
  for (const tile of hand) {
    if (tile.includes(e[0])) out.push({ tile, side: 'L' })
    // Con los dos extremos iguales, ambos lados son la misma jugada.
    if (e[0] !== e[1] && tile.includes(e[1])) out.push({ tile, side: 'R' })
  }
  return out.length ? out : [null]
}
export const sameMove = (a: DMove, b: DMove) => (!a || !b ? a === b : same(a.tile, b.tile) && a.side === b.side)

export function apply(s: DState, m: DMove): DState {
  if (!legal(s).some((x) => sameMove(x, m))) throw new Error(`Jugada ilegal: ${JSON.stringify(m)}`)
  const seat = s.turn
  const e = ends(s)
  const n: DState = { ...s, log: [...s.log, { seat, move: m, ends: e }], turn: ((seat + 1) % 4) as Seat, must66: false }
  if (!m) {
    n.passes = s.passes + 1
    n.lacks = s.lacks.map((l, k) => (k === seat ? l.map((v, num) => v || e!.includes(num)) : l))
    if (n.passes === 4) n.over = blocked(n)
    return n
  }
  n.passes = 0
  n.hands = s.hands.map((h, k) => (k === seat ? h.filter((t) => !same(t, m.tile)) : h))
  const [a, b] = m.tile
  if (!e) n.line = [[a, b]]
  else if (m.side === 'L') { n.line = [b === e[0] ? [a, b] : [b, a], ...s.line]; n.anchor = s.anchor + 1 }
  else n.line = [...s.line, a === e[1] ? [a, b] : [b, a]]
  if (!n.hands[seat].length) {
    const capicua = !!e && e[0] !== e[1] && m.tile.includes(e[0]) && m.tile.includes(e[1])
    n.over = { team: teamOf(seat), points: n.hands.reduce((x, h) => x + pips(h), 0) + (capicua ? 25 : 0), how: 'domino', capicua, seat }
  } else {
    // Tranque: el número de los dos extremos ya salió entero y nadie podrá jugar.
    const [l, r] = ends(n)!
    if (l === r && n.line.filter((t) => t.includes(l)).length === 7) n.over = blocked(n)
  }
  return n
}
function blocked(n: DState): DState['over'] {
  const t = [pips(n.hands[0]) + pips(n.hands[2]), pips(n.hands[1]) + pips(n.hands[3])]
  return { team: t[0] === t[1] ? null : t[0] < t[1] ? 0 : 1, points: t[0] === t[1] ? 0 : t[0] + t[1], how: 'tranque', capicua: false, seat: null }
}

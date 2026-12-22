import { ALL, apply, ends, legal, pips, same, teamOf, type DMove, type DState, type Tile } from './rules'

export const DOMINO_LEVELS = 10
/** Rivales por nivel: repartos imaginados por jugada (0 = juega por reglas simples), azar y meta de puntos. */
export const dominoLevel = (k: number) => ({
  worlds: [0, 0, 0, 6, 12, 20, 35, 55, 80, 120][k - 1],
  slip: [0.7, 0.35, 0, 0.15, 0.1, 0.05, 0, 0, 0, 0][k - 1],
  goal: [60, 80, 100, 100, 100, 150, 150, 150, 200, 200][k - 1],
})
/** Tu compañero juega siempre igual de bien: subir de nivel mejora a los rivales, no lo empeora a él. */
export const PARTNER = 50

const counts = (tiles: Tile[]) => { const c = new Array(7).fill(0); for (const [a, b] of tiles) { c[a]++; if (a !== b) c[b]++ } return c }

/** Juego por reglas: soltar dobles y fichas pesadas, y conservar números variados. Solo mira su propia mano. */
export function simple(s: DState, rnd: () => number = Math.random): DMove {
  const moves = legal(s)
  if (moves.length === 1) return moves[0]
  const c = counts(s.hands[s.turn])
  const e = ends(s)
  let best = moves[0]
  let top = -Infinity
  for (const m of moves) {
    const [a, b] = m!.tile
    const rest = e ? (m!.side === 'L' ? e[1] : e[0]) : -1
    const next = e ? (a === (m!.side === 'L' ? e[0] : e[1]) ? b : a) : Math.max(a, b)
    const v = (a === b ? 4 : 0) + (a + b) * 0.25 + c[next] * 1.2 + (rest >= 0 ? c[rest] * 0.4 : 0) + rnd() * 1.2
    if (v > top) { top = v; best = m }
  }
  return best
}

/** Reparto posible de las fichas ocultas: respeta cuántas tiene cada uno y los números que demostró no tener. */
export function imagine(s: DState, seat: number, rnd: () => number = Math.random): Tile[][] {
  const hidden = ALL.filter((t) => !s.hands[seat].some((x) => same(x, t)) && !s.line.some((x) => same(x, t)))
  const others = [0, 1, 2, 3].filter((k) => k !== seat)
  const fits = (t: Tile, k: number) => !s.lacks[k][t[0]] && !s.lacks[k][t[1]]
  for (let tries = 0; tries < 40; tries++) {
    const free = tries < 39
    const room = s.hands.map((h) => h.length)
    const out: Tile[][] = s.hands.map((h, k) => (k === seat ? h : []))
    // Primero las fichas con menos dueños posibles.
    const order = hidden.map((t) => ({ t, w: others.filter((k) => fits(t, k)).length + rnd() })).sort((a, b) => a.w - b.w)
    let ok = true
    for (const { t } of order) {
      const can = others.filter((k) => out[k].length < room[k] && (!free || fits(t, k)))
      if (!can.length) { ok = false; break }
      let r = rnd() * can.reduce((x, k) => x + room[k] - out[k].length, 0)
      const k = can.find((q) => (r -= room[q] - out[q].length) < 0) ?? can[can.length - 1]
      out[k].push(t)
    }
    if (ok) return out
  }
  return s.hands
}

export interface Rated { move: DMove; value: number }
/** Valor medio de cada jugada en puntos para tu pareja, jugándola en muchos repartos posibles. */
export function rate(s: DState, worlds: number, rnd: () => number = Math.random): Rated[] {
  const moves = legal(s)
  const team = teamOf(s.turn)
  const sum = moves.map(() => 0)
  if (moves.length > 1) for (let w = 0; w < worlds; w++) {
    const hands = imagine(s, s.turn, rnd)
    moves.forEach((m, k) => {
      let g = apply({ ...s, hands }, m)
      while (!g.over) g = apply(g, simple(g, rnd))
      if (g.over.team !== null) sum[k] += (g.over.team === team ? 1 : -1) * (g.over.points + 15)
    })
  }
  return moves.map((move, k) => ({ move, value: sum[k] / Math.max(1, worlds) })).sort((a, b) => b.value - a.value)
}

export function botMove(s: DState, worlds: number, slip = 0, rnd: () => number = Math.random): DMove {
  const moves = legal(s)
  if (moves.length === 1) return moves[0]
  if (rnd() < slip) return moves[Math.floor(rnd() * moves.length)]
  return worlds ? rate(s, worlds, rnd)[0].move : simple(s, rnd)
}
export const weight = pips

// La escalera de decisión que enseña la escuela: seis preguntas en orden. Solo usa información que tiene el jugador.
import { apply, ends, legal, pips, same, type DMove, type DState, type Tile } from '../rules'

export const RUNGS = [
  { id: 1, q: '¿Puedo ganar ya?', a: 'Dominar, o trancar con ventaja clara de puntos.' },
  { id: 2, q: '¿Puedo dejar sin juego al que sigue?', a: 'Los dos extremos con números que le faltan, y yo con una ficha para volver a entrar.' },
  { id: 3, q: '¿Puedo ponerle un número que le falta?', a: 'Al menos un extremo que no pueda jugar.' },
  { id: 4, q: '¿Tengo un doble que se me puede quedar?', a: 'Si ya se ven cinco o más fichas de su número, sale ahora.' },
  { id: 5, q: '¿Con cuál sigo teniendo salida?', a: 'Prefiere la que deja tu número repetido y te guarda una jugada.' },
  { id: 6, q: '¿Siguen empatadas?', a: 'Suelta la más pesada.' },
] as const

export interface Facts {
  move: DMove
  after: DState
  rung: number
  /** Fichas de tu mano que podrías jugar en los extremos que dejas. */
  exits: number
  double: boolean
  /** Fichas de ese número que ya ves (mesa + mano). */
  seen: number
  /** Número nuevo que queda en la mesa y cuántas fichas tuyas lo llevan. */
  puts: number
  repeats: number
  nextLacks: number[]
  partnerDry: boolean
  /** Puntos estimados de ventaja si la jugada tranca. */
  block: number | null
  weight: number
}

export const seenOf = (s: DState, seat: number, n: number) => s.line.filter((t) => t.includes(n)).length + s.hands[seat].filter((t) => t.includes(n)).length

/** Ventaja esperada en un tranque: lo que no ves se reparte según cuántas fichas tiene cada uno. */
export function blockEdge(after: DState, seat: number) {
  const n = after.hands.map((h) => h.length)
  const mine = pips(after.hands[seat])
  const hidden = 168 - pips(after.line) - mine
  const [a, p, b] = [n[(seat + 1) % 4], n[(seat + 2) % 4], n[(seat + 3) % 4]]
  const each = hidden / (a + p + b || 1)
  return each * (a + b) - (mine + each * p)
}

export function facts(s: DState, move: NonNullable<DMove>): Facts {
  const seat = s.turn
  const next = (seat + 1) % 4
  const mate = (seat + 2) % 4
  const after = apply(s, move)
  const e = ends(after)!
  const before = ends(s)
  const [a, b] = move.tile
  const at = before ? (move.side === 'L' ? before[0] : before[1]) : a
  const puts = before ? (a === at ? b : a) : b
  const rest = s.hands[seat].filter((t: Tile) => !same(t, move.tile))
  const exits = rest.filter((t) => t.includes(e[0]) || t.includes(e[1])).length
  const nextLacks = [...new Set(e)].filter((n) => s.lacks[next][n])
  const dry = nextLacks.length === new Set(e).size
  const double = a === b
  const seen = double ? seenOf(s, seat, a) : 0
  const block = after.over?.how === 'tranque' ? blockEdge(after, seat) : null
  let rung = exits ? 5 : 6
  if (double && seen >= 5) rung = 4
  if (exits && nextLacks.length) rung = 3
  if (exits && dry) rung = 2
  if (block !== null) rung = block > 10 ? 1 : 7
  if (after.over?.how === 'domino') rung = 1
  return { move, after, rung, exits, double, seen, puts, repeats: rest.filter((t) => t.includes(puts)).length, nextLacks, partnerDry: s.lacks[mate][e[0]] && s.lacks[mate][e[1]], block, weight: a + b }
}

/** Jugadas ordenadas según la escalera; dentro de un peldaño: dobles, número repetido y peso. */
export function ladder(s: DState): Facts[] {
  const moves = legal(s).filter((m) => m !== null) as NonNullable<DMove>[]
  const tie = (f: Facts) => (f.double ? (f.repeats || !s.line.length ? 4 : 2) : 0) + f.repeats * 1.2 + f.weight * 0.25
  return moves.map((m) => facts(s, m)).sort((x, y) => x.rung - y.rung || tie(y) - tie(x))
}

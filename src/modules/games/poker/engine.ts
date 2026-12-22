// Un solo motor de apuestas con límite para dos variantes: Kuhn (tres cartas, una ronda) y Hold'em mano a mano.
import { DECK, handName, rankOf, score, shuffled, type Card } from './cards'

export type Kind = 'kuhn' | 'holdem'
export type Action = 'check' | 'call' | 'raise' | 'fold'
export interface Hand {
  kind: Kind
  /** Cartas de cada jugador. En Hold'em el 0 tiene el botón y la ciega pequeña; en Kuhn, el 0 habla primero. */
  hole: [Card[], Card[]]
  /** Las cinco comunes, ya decididas; se ven según la ronda. */
  board: Card[]
  street: number
  /** Total puesto por cada uno en la mano y en la ronda actual. */
  put: [number, number]
  bet: [number, number]
  turn: 0 | 1
  acted: number
  raises: number
  /** Veces que cada uno apostó o subió en la mano. */
  aggr: [number, number]
  log: { p: 0 | 1; a: Action; street: number; amount: number }[]
  over: { winner: 0 | 1 | null; amount: number; how: 'fold' | 'show' } | null
  /** Desde qué asiento se mira la mesa. */
  hero: 0 | 1
}

export const STREETS = ['antes del flop', 'flop', 'turn', 'river']
const SHOWN = [0, 3, 4, 5]
export const visible = (h: Hand) => h.board.slice(0, h.over?.how === 'show' ? 5 : SHOWN[h.street])
export const pot = (h: Hand) => h.put[0] + h.put[1]
export const debt = (h: Hand) => h.bet[1 - h.turn] - h.bet[h.turn]
export const betSize = (h: Hand) => (h.kind === 'kuhn' ? 1 : h.street < 2 ? 2 : 4)
const cap = (h: Hand) => (h.kind === 'kuhn' ? 1 : 4)

export function deal(kind: Kind, hole: [Card[], Card[]], board: Card[], hero: 0 | 1): Hand {
  const kuhn = kind === 'kuhn'
  return {
    kind, hole, board, hero, street: 0, put: kuhn ? [1, 1] : [1, 2], bet: kuhn ? [0, 0] : [1, 2],
    turn: 0, acted: 0, raises: kuhn ? 0 : 1, aggr: [0, 0], log: [], over: null,
  }
}
/** J, Q y K de picas. */
export const KUHN = [36, 40, 44]
export function randomDeal(kind: Kind, hero: 0 | 1, rnd: () => number = Math.random) {
  const d = shuffled(kind === 'kuhn' ? KUHN : DECK, rnd)
  return kind === 'kuhn' ? deal(kind, [[d[0]], [d[1]]], [], hero) : deal(kind, [d.slice(0, 2), d.slice(2, 4)], d.slice(4, 9), hero)
}

export function legal(h: Hand): Action[] {
  if (h.over) return []
  const up: Action[] = h.raises < cap(h) ? ['raise'] : []
  return debt(h) > 0 ? ['fold', 'call', ...up] : ['check', ...up]
}

export function act(s: Hand, a: Action): Hand {
  if (!legal(s).includes(a)) throw new Error(`Jugada ilegal: ${a}`)
  const h: Hand = { ...s, put: [...s.put], bet: [...s.bet], aggr: [...s.aggr], log: [...s.log] }
  const p = h.turn
  const owe = debt(h)
  const pay = a === 'raise' ? owe + betSize(h) : a === 'call' ? owe : 0
  h.put[p] += pay
  h.bet[p] += pay
  h.log.push({ p, a, street: h.street, amount: pay })
  if (a === 'fold') {
    h.over = { winner: (1 - p) as 0 | 1, amount: h.put[p], how: 'fold' }
    return h
  }
  if (a === 'raise') { h.raises++; h.aggr[p]++; h.acted = 1 } else h.acted++
  h.turn = (1 - p) as 0 | 1
  if (h.acted < 2) return h
  if (h.kind === 'kuhn' || h.street === 3) {
    const v = h.hole.map((c) => (h.kind === 'kuhn' ? rankOf(c[0]) : score([...c, ...h.board])))
    h.over = { winner: v[0] === v[1] ? null : v[0] > v[1] ? 0 : 1, amount: h.put[0], how: 'show' }
    return h
  }
  h.street++
  h.bet = [0, 0]
  h.acted = 0
  h.raises = 0
  h.turn = 1
  return h
}

export const actionName = (h: Hand, a: Action) =>
  a === 'fold' ? 'se retira' : a === 'check' ? 'pasa' : a === 'call' ? `paga ${debt(h)}` : h.bet[1 - h.turn] > 0 ? `sube a ${h.bet[1 - h.turn] + betSize(h)}` : `apuesta ${betSize(h)}`
export const made = (h: Hand, p: 0 | 1) => (h.kind === 'kuhn' ? 'JQK'[rankOf(h.hole[p][0]) - 9] : visible(h).length ? handName([...h.hole[p], ...visible(h)]) : '')
/** Fichas que gana (o pierde) un jugador al acabar. */
export const net = (h: Hand, p: 0 | 1) => (!h.over || h.over.winner === null ? 0 : h.over.winner === p ? h.over.amount : -h.over.amount)

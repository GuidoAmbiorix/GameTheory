/** Carta 0–51: valor = c >> 2 (0 = 2 … 12 = A), palo = c & 3 (♠ ♥ ♦ ♣). */
export type Card = number
export const RANKS = '23456789TJQKA'
const SUITS = 'shdc'
export const rankOf = (c: Card) => c >> 2
export const suitOf = (c: Card) => c & 3
export const parse = (s: string): Card => RANKS.indexOf(s[0]) * 4 + SUITS.indexOf(s[1])
export const face = (c: Card) => ({ rank: RANKS[rankOf(c)] === 'T' ? '10' : RANKS[rankOf(c)], suit: '♠♥♦♣'[suitOf(c)], red: suitOf(c) === 1 || suitOf(c) === 2 })

export function shuffled(cards: Card[], rnd: () => number = Math.random) {
  const a = [...cards]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
export const DECK: Card[] = Array.from({ length: 52 }, (_, i) => i)

export const HAND_NAMES = ['carta alta', 'pareja', 'doble pareja', 'trío', 'escalera', 'color', 'full', 'póker', 'escalera de color']

const straightTop = (mask: number) => {
  for (let h = 12; h >= 4; h--) if (((mask >> (h - 4)) & 31) === 31) return h
  // A-2-3-4-5: el as cuenta como uno.
  return (mask & 0b1000000001111) === 0b1000000001111 ? 3 : -1
}

/** Valor de la mejor mano de cinco entre 5 y 7 cartas. Mayor es mejor; los empates dan el mismo número. */
export function score(cards: Card[]): number {
  const count = new Array(13).fill(0)
  const suits = [0, 0, 0, 0]
  const bySuit = [0, 0, 0, 0]
  let mask = 0
  for (const c of cards) {
    count[c >> 2]++
    suits[c & 3]++
    bySuit[c & 3] |= 1 << (c >> 2)
    mask |= 1 << (c >> 2)
  }
  const pack = (type: number, ranks: number[]) => {
    let v = type
    for (let k = 0; k < 5; k++) v = v * 13 + (ranks[k] ?? 0)
    return v
  }
  const top = (m: number, n: number, skip: number[] = []) => {
    const out: number[] = []
    for (let r = 12; r >= 0 && out.length < n; r--) if ((m >> r) & 1 && !skip.includes(r)) out.push(r)
    return out
  }
  const flush = suits.findIndex((n) => n >= 5)
  if (flush >= 0) {
    const s = straightTop(bySuit[flush])
    if (s >= 0) return pack(8, [s])
  }
  const of = (n: number) => { const o: number[] = []; for (let r = 12; r >= 0; r--) if (count[r] === n) o.push(r); return o }
  const quads = of(4)
  const trips = of(3)
  const pairs = of(2)
  if (quads.length) return pack(7, [quads[0], ...top(mask, 1, [quads[0]])])
  if (trips.length > 1 || (trips.length && pairs.length)) return pack(6, [trips[0], Math.max(trips[1] ?? -1, pairs[0] ?? -1)])
  if (flush >= 0) return pack(5, top(bySuit[flush], 5))
  const s = straightTop(mask)
  if (s >= 0) return pack(4, [s])
  if (trips.length) return pack(3, [trips[0], ...top(mask, 2, [trips[0]])])
  if (pairs.length > 1) return pack(2, [pairs[0], pairs[1], ...top(mask, 1, [pairs[0], pairs[1]])])
  if (pairs.length) return pack(1, [pairs[0], ...top(mask, 3, [pairs[0]])])
  return pack(0, top(mask, 5))
}
export const handName = (cards: Card[]) => HAND_NAMES[Math.floor(score(cards) / 13 ** 5)]

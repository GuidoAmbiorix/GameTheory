/** Subasta de valor común a sobre cerrado: todos estiman lo mismo con error y gana la oferta más alta. */
export const AUCTION_LEVELS = 8
export const ROUNDS = 12
export const auctionLevel = (k: number) => ({
  rivals: [1, 2, 2, 3, 3, 4, 5, 6][k - 1],
  error: [8, 8, 12, 12, 16, 16, 20, 20][k - 1],
  /** Cuánto recortan los rivales su estimación, en veces el error. 1 es el equilibrio aproximado. */
  shade: [1.3, 1.25, 1.2, 1.1, 1, 1, 1, 1][k - 1],
})
export interface Lot { value: number; mine: number; others: number[]; bids: number[] }

export function lot(level: number, rnd: () => number = Math.random): Lot {
  const { rivals, error, shade } = auctionLevel(level)
  const value = Math.round(40 + rnd() * 60)
  const guess = () => value + Math.round((rnd() * 2 - 1) * error)
  const others = Array.from({ length: rivals }, guess)
  return { value, mine: guess(), others, bids: others.map((s) => Math.max(1, Math.round(s - shade * error))) }
}
/** Ganancia de una oferta; 0 = no participar. En empate se lo lleva el rival. */
export const profit = (l: Lot, bid: number) => (bid > Math.max(...l.bids) ? l.value - bid : 0)
/** Referencia: recortar la estimación en todo el margen de error. */
export const reference = (l: Lot, level: number) => profit(l, l.mine - auctionLevel(level).error)
export function auctionStars(total: number, ref: number) {
  if (total <= 0) return 0
  const goal = Math.max(ref, 4)
  return total >= goal ? 3 : total >= goal * 0.5 ? 2 : 1
}

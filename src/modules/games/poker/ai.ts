import { DECK, rankOf, score, shuffled, suitOf, type Card } from './cards'
import { debt, legal, pot, visible, type Action, type Hand, type Kind } from './engine'

export const POKER_LEVELS = 10
interface KuhnStyle { name: string; tip: string; /** [abre J, abre K, paga Q de primero, farol J tras pase, paga Q de segundo] */ p: number[] }
/** Rivales de Kuhn: dos con una fuga clara y uno en equilibrio (α = 1/6). */
export const KUHN_STYLES: KuhnStyle[] = [
  { name: 'Miedoso', tip: 'casi nunca farolea y se retira de más', p: [0, 1, 0.1, 0, 0.05] },
  { name: 'Farolero', tip: 'apuesta con la peor carta demasiadas veces', p: [0.8, 1, 0.8, 0.85, 0.8] },
  { name: 'Equilibrio', tip: 'mezcla en la proporción exacta: nada que explotar', p: [1 / 6, 1 / 2, 1 / 2, 1 / 3, 1 / 3] },
]
interface HoldemStyle { /** Error de estimación de su probabilidad */ noise: number; /** Cuánto lee tus apuestas */ read: number; bluff: number; /** Paga aunque el precio no alcance */ loose: number; sims: number }
export const HOLDEM_STYLES: HoldemStyle[] = [
  { noise: 0.5, read: 0, bluff: 0, loose: 0.22, sims: 60 },
  { noise: 0.35, read: 0, bluff: 0.05, loose: 0.16, sims: 80 },
  { noise: 0.25, read: 0.3, bluff: 0.08, loose: 0.1, sims: 120 },
  { noise: 0.15, read: 0.6, bluff: 0.12, loose: 0.05, sims: 200 },
  { noise: 0.1, read: 0.8, bluff: 0.16, loose: 0.02, sims: 300 },
  { noise: 0.05, read: 1, bluff: 0.18, loose: 0, sims: 450 },
  { noise: 0, read: 1, bluff: 0.2, loose: 0, sims: 700 },
]
export const pokerLevel = (k: number): { kind: Kind; hands: number; style: number } => (k <= 3 ? { kind: 'kuhn', hands: 20, style: k - 1 } : { kind: 'holdem', hands: 8 + k, style: k - 4 })

export function kuhnMove(h: Hand, style: number, rnd: () => number = Math.random): Action {
  const [openJ, openK, callQ1, bluffJ, callQ2] = KUHN_STYLES[style].p
  const card = rankOf(h.hole[h.turn][0]) - 9 // 0 J · 1 Q · 2 K
  const first = h.turn === 0
  if (debt(h) > 0) return card === 2 ? 'call' : card === 0 ? 'fold' : rnd() < (first ? callQ1 : callQ2) ? 'call' : 'fold'
  const bet = card === 1 ? 0 : first ? (card === 0 ? openJ : openK) : card === 0 ? bluffJ : 1
  return rnd() < bet ? 'raise' : 'check'
}

/** Fuerza aproximada de una mano inicial, de 0 a 1. */
export function preflop([a, b]: Card[]) {
  const hi = Math.max(rankOf(a), rankOf(b))
  const lo = Math.min(rankOf(a), rankOf(b))
  if (hi === lo) return 0.55 + hi * 0.037
  return Math.min(0.95, 0.12 + hi * 0.036 + lo * 0.019 + (suitOf(a) === suitOf(b) ? 0.05 : 0) + (hi - lo === 1 ? 0.04 : hi - lo === 2 ? 0.02 : 0))
}

/**
 * Probabilidad de ganar de un jugador por simulación. `read` pondera las manos del rival según cuánto apostó:
 * es la actualización bayesiana, porque quien apuesta más suele tener más.
 */
export function equity(h: Hand, p: 0 | 1, sims: number, read = 1, rnd: () => number = Math.random) {
  const mine = h.hole[p]
  const shown = visible(h)
  const rest = DECK.filter((c) => !mine.includes(c) && !shown.includes(c))
  const pairs = Array.from({ length: Math.min(90, sims) }, () => shuffled(rest, rnd).slice(0, 2))
  const power = pairs.map((q) => (shown.length ? score([...q, ...shown]) : preflop(q)))
  const order = [...power].sort((a, b) => a - b)
  const push = h.aggr[1 - p] * read
  const weight = power.map((v) => (0.12 + order.indexOf(v) / order.length) ** push)
  let won = 0
  let all = 0
  for (let k = 0; k < sims; k++) {
    const i = k % pairs.length
    const board = [...shown]
    while (board.length < 5) {
      const c = rest[Math.floor(rnd() * rest.length)]
      if (!pairs[i].includes(c) && !board.includes(c)) board.push(c)
    }
    const a = score([...mine, ...board])
    const b = score([...pairs[i], ...board])
    won += weight[i] * (a > b ? 1 : a === b ? 0.5 : 0)
    all += weight[i]
  }
  return won / all
}
/** Probabilidad mínima para que pagar no pierda fichas. */
export const potOdds = (h: Hand) => debt(h) / (pot(h) + debt(h))

export function holdemMove(h: Hand, style: number, rnd: () => number = Math.random): Action {
  const s = HOLDEM_STYLES[style]
  const can = legal(h)
  const up = can.includes('raise')
  const eq = equity(h, h.turn, s.sims, s.read, rnd) + (rnd() - 0.5) * s.noise
  if (debt(h) > 0) {
    if (up && eq > 0.64 + 0.05 * h.raises) return 'raise'
    return eq + s.loose >= potOdds(h) ? 'call' : 'fold'
  }
  if (up && (eq > 0.56 || (eq < 0.42 && rnd() < s.bluff))) return 'raise'
  return 'check'
}
export const machineMove = (h: Hand, style: number, rnd: () => number = Math.random) => (h.kind === 'kuhn' ? kuhnMove(h, style, rnd) : holdemMove(h, style, rnd))

export interface Advice { good: boolean; text: string }
/** Revisa una decisión tuya con la información que tenías en ese momento. null = nada que decir. */
export function review(h: Hand, a: Action): Advice | null {
  const p = h.turn
  if (h.kind === 'kuhn') {
    const card = rankOf(h.hole[p][0]) - 9
    if (debt(h) > 0) {
      if (card === 2) return a === 'call' ? null : { good: false, text: 'Te retiraste con K: es la carta más alta y siempre gana. Pagar es dominante.' }
      if (card === 0) return a === 'fold' ? { good: true, text: 'Con J y una apuesta en contra, retirarse es dominante: J nunca gana.' } : { good: false, text: 'Pagaste con J: no le gana a ninguna carta. Retirarse es dominante.' }
      return null
    }
    if (card === 1 && a === 'raise') return { good: false, text: 'Apostaste con Q: J se retira y K paga. Solo te pagan cuando pierdes; pasar es mejor.' }
    if (card === 2 && p === 1 && a === 'check') return { good: false, text: 'Pasaste con K de segundo: apostar nunca pierde y a veces te pagan.' }
    return null
  }
  const eq = equity(h, p, 600)
  const pc = (x: number) => `${Math.round(x * 100)} %`
  if (debt(h) > 0) {
    const need = potOdds(h)
    if (a === 'call' && eq < need - 0.05) return { good: false, text: `Pagaste con cerca de ${pc(eq)} de ganar cuando el precio pedía ${pc(need)}.` }
    if (a === 'fold' && eq > need + 0.08) return { good: false, text: `Te retiraste con cerca de ${pc(eq)} de ganar; bastaba ${pc(need)} para pagar.` }
    if (a === 'fold' && eq < need) return { good: true, text: `Buena retirada: cerca de ${pc(eq)} de ganar contra ${pc(need)} que pedía el precio.` }
    if (a === 'call' && eq >= need) return { good: true, text: `Pago correcto: cerca de ${pc(eq)} de ganar y solo pedía ${pc(need)}.` }
    return null
  }
  if (a === 'check' && eq > 0.72) return { good: false, text: `Pasaste con cerca de ${pc(eq)} de ganar: apostar por valor habría hecho crecer el pozo a tu favor.` }
  return null
}

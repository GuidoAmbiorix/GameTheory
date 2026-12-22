// Nim normal: montones de fichas; en tu turno quitas una o más de UN montón. Quien quita la última gana.
// Teorema de Bouton: la posición es perdedora para quien mueve (posición P) si y solo si la suma nim
// (XOR de los montones) es 0. Desde cualquier otra (posición N) existe una jugada que la deja en 0.

export interface NimState {
  heaps: number[]
  /** 0 = quien empezó, 1 = el otro. */
  turn: 0 | 1
}
export interface NimMove {
  heap: number
  take: number
}

export const HEAP_NAMES = 'ABCDEFGH'

export const nimSum = (heaps: number[]) => heaps.reduce((x, h) => x ^ h, 0)

export const initial = (heaps: number[]): NimState => ({ heaps: [...heaps], turn: 0 })

export const isLegal = (s: NimState, m: NimMove) =>
  Number.isInteger(m.heap) && Number.isInteger(m.take) && m.heap >= 0 && m.heap < s.heaps.length && m.take >= 1 && m.take <= s.heaps[m.heap]

export function apply(s: NimState, m: NimMove): NimState {
  if (!isLegal(s, m)) throw new Error(`Jugada ilegal: ${HEAP_NAMES[m.heap]}-${m.take}`)
  const heaps = [...s.heaps]
  heaps[m.heap] -= m.take
  return { heaps, turn: (1 - s.turn) as 0 | 1 }
}

export const isOver = (s: NimState) => s.heaps.every((h) => h === 0)

/** Con la partida terminada, ganó quien hizo la última jugada: el que NO tiene el turno. */
export const winner = (s: NimState): 0 | 1 | null => (isOver(s) ? ((1 - s.turn) as 0 | 1) : null)

export function legalMoves(s: NimState): NimMove[] {
  const out: NimMove[] = []
  s.heaps.forEach((h, heap) => {
    for (let take = 1; take <= h; take++) out.push({ heap, take })
  })
  return out
}

/** La jugada que deja la suma nim en 0, si existe (posición N). */
export function winningMove(s: NimState): NimMove | null {
  const x = nimSum(s.heaps)
  if (x === 0) return null
  for (let heap = 0; heap < s.heaps.length; heap++) {
    const target = s.heaps[heap] ^ x
    if (target < s.heaps[heap]) return { heap, take: s.heaps[heap] - target }
  }
  return null
}

export const label = (m: NimMove, before: NimState) =>
  `${HEAP_NAMES[m.heap]} −${m.take} (${before.heaps[m.heap]}→${before.heaps[m.heap] - m.take})`

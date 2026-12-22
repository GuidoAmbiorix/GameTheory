/** Dados del mentiroso, uno contra uno y sin comodines. */
export const LIAR_LEVELS = 8
export const liarLevel = (k: number) => ({
  dice: [2, 3, 3, 4, 4, 5, 5, 6][k - 1],
  noise: [0.5, 0.35, 0.2, 0.12, 0.08, 0.04, 0, 0][k - 1],
  /** Cuánto cree que tus apuestas dicen de tus dados. */
  read: [0, 0, 0.3, 0.5, 0.7, 0.8, 1, 1][k - 1],
  bluff: [0, 0.05, 0.1, 0.15, 0.2, 0.22, 0.25, 0.25][k - 1],
})
export interface Bid { n: number; face: number }
export const roll = (n: number, rnd: () => number = Math.random) => Array.from({ length: n }, () => 1 + Math.floor(rnd() * 6)).sort()
export const count = (dice: number[], face: number) => dice.filter((d) => d === face).length
export const higher = (a: Bid, b: Bid | null) => !b || a.n > b.n || (a.n === b.n && a.face > b.face)

/** Probabilidad de al menos k éxitos en n dados. */
export function atLeast(n: number, k: number, p = 1 / 6) {
  if (k <= 0) return 1
  let sum = 0
  let c = 1
  for (let i = 0; i <= n; i++) {
    if (i >= k) sum += c * p ** i * (1 - p) ** (n - i)
    c = (c * (n - i)) / (i + 1)
  }
  return Math.min(1, sum)
}
/** Probabilidad de que una apuesta sea cierta viendo solo tus dados. */
export const truth = (mine: number[], hidden: number, b: Bid, p = 1 / 6) => atLeast(hidden, b.n - count(mine, b.face), p)

/** null = «mentira». `said` son los números que ya apostó el otro. */
export function liarMove(mine: number[], hidden: number, last: Bid | null, said: number[], level: number, rnd: () => number = Math.random): Bid | null {
  const { noise, read, bluff } = liarLevel(level)
  const p = (f: number) => 1 / 6 + (said.includes(f) ? 0.2 * read : 0)
  const blur = () => (rnd() - 0.5) * noise
  const total = mine.length + hidden
  const options: { b: Bid; v: number }[] = []
  for (let face = 1; face <= 6; face++) for (let n = last?.n ?? 1; n <= Math.min(total, (last?.n ?? 1) + 1); n++) {
    const b = { n, face }
    if (higher(b, last)) options.push({ b, v: truth(mine, hidden, b, p(face)) + blur() })
  }
  options.sort((x, y) => y.v - x.v)
  if (last) {
    const doubt = 1 - truth(mine, hidden, last, p(last.face)) + blur()
    // Subir solo deja de perder si le creen o si es cierto; llamar gana con probabilidad `doubt`.
    if (!options.length || doubt > Math.max(0.5, options[0].v)) return null
  }
  // Abrir siempre con la apuesta más segura delataría sus dados.
  if (options.length > 1 && rnd() < bluff) return options[1 + Math.floor(rnd() * Math.min(3, options.length - 1))].b
  return options[0].b
}

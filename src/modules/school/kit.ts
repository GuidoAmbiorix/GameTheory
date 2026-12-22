// Piezas comunes para fabricar ejercicios.
import type { Rnd } from './types'

export const int = (rnd: Rnd, n: number) => Math.floor(rnd() * n)
/** Entero entre a y b, ambos incluidos. */
export const span = (rnd: Rnd, a: number, b: number) => a + int(rnd, b - a + 1)
export const pick = <T,>(rnd: Rnd, xs: readonly T[]): T => xs[int(rnd, xs.length)]
export const mix = <T,>(rnd: Rnd, xs: readonly T[]) => xs.map((x) => [rnd(), x] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1])
export const list = (xs: (string | number)[]) => (xs.length < 2 ? String(xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`)
export const cap = (s: string) => s[0].toUpperCase() + s.slice(1)
export const pct = (x: number) => `${Math.round(x * 100)} %`
export const dec = (x: number, n = 2) => x.toFixed(n).replace('.', ',').replace('-', '−')

/** Cuatro opciones numéricas ordenadas alrededor de la correcta. */
export function numbers(rnd: Rnd, right: number, step = 1, min = 0, max = Infinity, show: (n: number) => string = String) {
  const set = new Set([right])
  for (let k = 0; set.size < 4 && k < 200; k++) {
    const v = right + (int(rnd, 7) - 3) * step
    if (v >= min && v <= max) set.add(v)
  }
  const xs = [...set].sort((a, b) => a - b)
  return { options: xs.map(show), answer: xs.indexOf(right) }
}
/** Mezcla la correcta con las falsas; quita repetidas. */
export function choice(rnd: Rnd, right: string, wrong: string[], n = 4) {
  const options = mix(rnd, [right, ...mix(rnd, [...new Set(wrong)].filter((w) => w !== right)).slice(0, n - 1)])
  return { options, answer: options.indexOf(right) }
}
/** Tarjeta de criterio: afirmación o caso con opciones fijas. */
export type Card = [q: string, options: string[], answer: number, why: string]
export const card = (kind: string, rnd: Rnd, cards: Card[]) => {
  const [q, options, answer, why] = pick(rnd, cards)
  const { options: o, answer: a } = choice(rnd, options[answer], options.filter((_, i) => i !== answer))
  return { kind, q, options: o, answer: a, why }
}

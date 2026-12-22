// «Regla oculta»: la tarea 2-4-6 de Wason. Todas las reglas aceptan 2-4-6, así que el ejemplo inicial no descarta ninguna.
export type Triple = [number, number, number]
export interface HiddenRule {
  id: string
  text: string
  test: (t: Triple) => boolean
}
const even = (n: number) => n % 2 === 0
const sum = (t: Triple) => t[0] + t[1] + t[2]

export const RULES: HiddenRule[] = [
  { id: 'creciente', text: 'Cada número es mayor que el anterior', test: ([a, b, c]) => a < b && b < c },
  { id: 'pares', text: 'Los tres son pares', test: (t) => t.every(even) },
  { id: 'de2en2', text: 'Suben de dos en dos', test: ([a, b, c]) => b - a === 2 && c - b === 2 },
  { id: 'distintos', text: 'Los tres son distintos', test: ([a, b, c]) => a !== b && b !== c && a !== c },
  { id: 'sumapar', text: 'La suma es par', test: (t) => even(sum(t)) },
  { id: 'positivos', text: 'Los tres son mayores que cero', test: (t) => t.every((n) => n > 0) },
  { id: 'extremos', text: 'El tercero es mayor que el primero', test: ([a, , c]) => c > a },
  { id: 'separacion', text: 'La separación entre ellos es la misma', test: ([a, b, c]) => b - a === c - b },
  { id: 'suma10', text: 'La suma es mayor que 10', test: (t) => sum(t) > 10 },
  { id: 'algunpar', text: 'Al menos uno es par', test: (t) => t.some(even) },
  { id: 'ultimo', text: 'El tercero es el mayor de los tres', test: ([a, b, c]) => c > a && c > b },
  { id: 'multiplo3', text: 'La suma es múltiplo de 3', test: (t) => sum(t) % 3 === 0 },
  { id: 'parescrecientes', text: 'Son pares y van en aumento', test: ([a, b, c]) => even(a) && even(b) && even(c) && a < b && b < c },
]
export const START: Triple = [2, 4, 6]
export const MAX_TESTS = [12, 9, 7, 5]

export interface Trial {
  t: Triple
  ok: boolean
}
/** Reglas que siguen siendo compatibles con todo lo probado. */
export const consistent = (trials: Trial[]) => RULES.filter((r) => trials.every((x) => r.test(x.t) === x.ok))

export function optionsFor(rule: HiddenRule, trials: Trial[], rnd: () => number = Math.random): HiddenRule[] {
  // Se ofrecen primero las que aún caben: así acertar exige haberlas descartado antes.
  const shuffle = (xs: HiddenRule[]) => xs.map((r) => ({ r, k: rnd() })).sort((a, b) => a.k - b.k).map((x) => x.r)
  const alive = new Set(consistent(trials).map((r) => r.id))
  const rest = RULES.filter((r) => r.id !== rule.id)
  const others = [...shuffle(rest.filter((r) => alive.has(r.id))), ...shuffle(rest.filter((r) => !alive.has(r.id)))].slice(0, 5)
  return shuffle([rule, ...others])
}

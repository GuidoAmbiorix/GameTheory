import type { Card } from '../srs'

export type Rnd = () => number
export const shuffle = <T>(xs: readonly T[], rnd: Rnd = Math.random): T[] => {
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export const GAMES = [
  { id: 'apuesta', name: 'Apuesta de memoria', text: 'Elige el significado y di cuánta seguridad tienes.', theory: 'Regla de puntuación honesta: a la larga, lo que más paga es decir tu seguridad real.' },
  { id: 'farol', name: '¿Verdad o farol?', text: 'La máquina dice una frase y su traducción. A veces miente.', theory: 'Señales: no sabes cuánto miente este rival. Obsérvalo y ajusta tu sospecha.' },
  { id: 'secreto', name: 'El secreto', text: 'Descubre en qué piensa la máquina con preguntas de sí o no.', theory: 'Información: la mejor pregunta parte las opciones que quedan por la mitad.' },
  { id: 'mercado', name: 'El mercado', text: 'Oyes seis precios, uno por uno. Compra o pasa: no se vuelve atrás.', theory: 'Parada óptima: deja pasar los dos primeros y compra el primero que los mejore.' },
] as const
export type LangGame = (typeof GAMES)[number]['id']

/** Hacen falta algunas palabras para que haya de dónde elegir. */
export const MIN_CARDS = 8

export interface Quiz {
  card: Card
  options: string[]
}
/** Preguntas con cuatro significados posibles, sin repetir texto. */
export function quizzes(pool: Card[], n: number, rnd: Rnd = Math.random): Quiz[] {
  const meanings = [...new Set(pool.map((c) => c.es))]
  return shuffle(pool, rnd).slice(0, n).map((card) => ({
    card,
    options: shuffle([card.es, ...shuffle(meanings.filter((m) => m !== card.es), rnd).slice(0, 3)], rnd),
  }))
}

export const BETS = [
  { p: 0.25, label: 'Adivino' },
  { p: 0.5, label: 'Quizá' },
  { p: 0.75, label: 'Casi seguro' },
  { p: 1, label: 'Lo sé' },
] as const
/** Regla cuadrática: en promedio, solo gana más quien dice su seguridad verdadera. */
export const betScore = (p: number, right: boolean) => Math.round(100 * (right ? 1 - (1 - p) ** 2 : -(p ** 2)))

export interface Claim {
  card: Card
  says: string
  lie: boolean
}
/** Un rival con su propia costumbre de mentir, que tú no conoces. */
export function claims(pool: Card[], n: number, rnd: Rnd = Math.random): Claim[] {
  const habit = [0.3, 0.5, 0.7][Math.floor(rnd() * 3)]
  return quizzes(pool, n, rnd).map(({ card, options }) => {
    const other = options.find((o) => o !== card.es)
    const lie = !!other && rnd() < habit
    return { card, says: lie ? other : card.es, lie }
  })
}

/** Seis precios distintos, en centenas. */
export const prices = (rnd: Rnd = Math.random) => shuffle(Array.from({ length: 28 }, (_, i) => (i + 3) * 100), rnd).slice(0, 6)
export const priceStars = (all: number[], paid: number) => Math.max(0, 3 - all.filter((p) => p < paid).length)

export const secretStars = (right: boolean, asked: number) => (!right ? 0 : asked <= 4 ? 3 : asked === 5 ? 2 : 1)
export const shareStars = (share: number) => (share >= 0.9 ? 3 : share >= 0.7 ? 2 : share >= 0.5 ? 1 : 0)

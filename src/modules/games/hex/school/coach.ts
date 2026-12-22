import type { Coaching } from '@/modules/school/types'
import { list } from '@/modules/school/kit'
import { connected, toName, type HexColor, type HexState } from '../rules'
import { BRIDGES, missing, other, shared } from './logic'

const free = (s: HexState) => s.cells.flatMap((v, i) => (v ? [] : [i]))
const put = (s: HexState, i: number, c: HexColor) => { const x = [...s.cells]; x[i] = c; return x }
export const instant = (s: HexState, c: HexColor) => free(s).filter((i) => connected(put(s, i, c), s.n, c))

/** Puentes propios que el rival ya pisó: [casilla que falta]. */
export function broken(s: HexState, me: HexColor) {
  const out = new Set<number>()
  s.cells.forEach((v, i) => {
    if (v !== me) return
    const [r, c] = [Math.floor(i / s.n), i % s.n]
    for (const [dr, dc] of BRIDGES) {
      const [rr, cc] = [r + dr, c + dc]
      if (rr < 0 || cc < 0 || rr >= s.n || cc >= s.n || s.cells[rr * s.n + cc] !== me) continue
      const two = shared(i, rr * s.n + cc, s.n)
      const gap = two.filter((x) => !s.cells[x])
      if (gap.length === 1 && two.some((x) => s.cells[x] === other(me))) out.add(gap[0])
    }
  })
  return [...out]
}
/** Casillas que acortan tu camino y alargan el del rival; primero las que más. */
export function double(s: HexState, me: HexColor) {
  const [a, b] = [missing(s.cells, s.n, me), missing(s.cells, s.n, other(me))]
  return free(s).map((i) => { const x = put(s, i, me); return { i, mine: a - missing(x, s.n, me), his: missing(x, s.n, other(me)) - b } })
    .filter((x) => x.mine > 0 && x.his > 0)
    .sort((x, y) => y.his - x.his || Math.hypot(Math.floor(x.i / s.n) - (s.n - 1) / 2, (x.i % s.n) - (s.n - 1) / 2) - Math.hypot(Math.floor(y.i / s.n) - (s.n - 1) / 2, (y.i % s.n) - (s.n - 1) / 2))
}

export function look(s: HexState): Coaching {
  const me = s.turn
  const nm = (i: number) => toName(i, s.n)
  const [a, b] = [missing(s.cells, s.n, me), missing(s.cells, s.n, other(me))]
  const win = instant(s, me)
  const lose = instant(s, other(me))
  const gaps = broken(s, me)
  const two = double(s, me).slice(0, 4)
  const mine = s.cells.flatMap((v, i) => (v === me ? [i] : []))
  const mid = nm(Math.floor((s.n * s.n) / 2))
  return {
    looks: [
      [`Te faltan ${a} piedras por el camino más corto.`, `Al rival le faltan ${b}.`, a < b ? 'Vas por delante.' : a === b ? 'Vais iguales, pero te toca a ti.' : 'Va por delante: probablemente toca bloquear.'],
      [lose.length ? `El rival gana en ${list(lose.map(nm))}: tápalo.` : 'El rival no gana en una jugada.', gaps.length ? `Te pisó un puente: complétalo en ${list(gaps.map(nm))}, salvo que ya no te haga falta.` : 'Ningún puente tuyo está pisado.'],
      [mine.length ? `Tienes ${mine.length} ${mine.length === 1 ? 'piedra' : 'piedras'}: cuenta solo las que están en tu camino.` : `Tablero vacío para ti: cerca de ${mid} llegas a los dos lados.`],
      ['¿Dónde es más estrecho el camino del rival? Bloquea con distancia, no pegado a su última piedra.'],
      [two.length ? `Acortan lo tuyo y alargan lo suyo: ${list(two.map((x) => nm(x.i)))}.` : 'Ninguna casilla hace las dos cosas a la vez: elige según quién va por delante.'],
    ],
    verdict: win.length ? { title: `Conecta en ${nm(win[0])}`, text: 'Ganas ahora.' }
      : lose.length ? { title: `Tapa ${nm(lose[0])}`, text: lose.length > 1 ? 'Hay más de una amenaza: si no las corta la misma piedra, la partida se escapa.' : 'Es obligatorio.' }
      : gaps.length ? { title: `Completa el puente en ${nm(gaps[0])}`, text: 'Es la respuesta natural mientras ese puente forme parte de tu camino.' }
      : !mine.length && !s.cells[Math.floor((s.n * s.n) / 2)] ? { title: `Empieza en ${mid}`, text: 'El centro queda a la misma distancia de tus dos lados y además estorba al rival.' }
      : two.length ? { title: `Mira ${nm(two[0].i)}`, text: 'Suma dos usos. Es una guía por distancias: no calcula respuestas del rival.' }
      : { title: a <= b ? 'Avanza con un puente' : 'Bloquea a distancia', text: 'Ninguna casilla sirve a la vez para las dos cosas.' },
  }
}

import { Chess } from 'chess.js'
import { expect, it } from 'vitest'
import type { Coaching } from '@/modules/school/types'
import { look as nim } from '@/modules/games/nim/school/coach'
import { apply, initial as nimStart, legalMoves, winner as nimWinner } from '@/modules/games/nim/rules'
import { look as hex } from '@/modules/games/hex/school/coach'
import { initial as hexStart, play, winner as hexWinner } from '@/modules/games/hex/rules'
import { look as poker } from '@/modules/games/poker/school/coach'
import { act, legal, randomDeal } from '@/modules/games/poker/engine'
import { look as chess } from '@/modules/games/chess/school/coach'

const seeded = (s: number) => () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296)
const times: Record<string, number[]> = {}
/** Una mirada por letra del método, sin huecos, y a tiempo para no trabar la pantalla. */
function check(name: string, letters: number, f: () => Coaching) {
  const t = performance.now()
  const c = f()
  ;(times[name] ??= []).push(performance.now() - t)
  expect(c.looks).toHaveLength(letters)
  for (const l of c.looks) expect(l.length).toBeGreaterThan(0)
  expect(JSON.stringify(c)).not.toMatch(/undefined|NaN|null|Infinity/)
  expect(c.verdict.title && c.verdict.text).toBeTruthy()
}
const any = <T>(rnd: () => number, xs: T[]) => xs[Math.floor(rnd() * xs.length)]

it('el entrenador acompaña partidas enteras sin huecos ni bloqueos', () => {
  const rnd = seeded(11)
  for (let g = 0; g < 10; g++) {
    let s = nimStart([3, 5, 7])
    while (nimWinner(s) === null) { check('nim', 4, () => nim(s)); s = apply(s, any(rnd, legalMoves(s))) }
  }
  for (const n of [5, 11]) {
    let s = hexStart(n)
    while (!hexWinner(s)) { check(`hex${n}`, 5, () => hex(s)); s = play(s, any(rnd, s.cells.flatMap((v, i) => (v ? [] : [i])))) }
  }
  for (const kind of ['kuhn', 'holdem'] as const) for (let g = 0; g < 12; g++) {
    let h = randomDeal(kind, (g % 2) as 0 | 1, rnd)
    while (!h.over) { if (h.turn === h.hero) check(kind, 5, () => poker(h)); h = act(h, any(rnd, legal(h))) }
  }
  for (let g = 0; g < 3; g++) {
    const c = new Chess()
    for (let k = 0; k < 90 && !c.isGameOver(); k++) { check('chess', 5, () => chess(c.fen())); c.move(any(rnd, c.moves())) }
  }
  // La mediana, no el máximo: el peor caso depende de qué más esté haciendo la máquina.
  for (const [k, v] of Object.entries(times)) expect(v.sort((a, b) => a - b)[v.length >> 1], `${k}: mediana en ms`).toBeLessThan(200)
}, 60000)

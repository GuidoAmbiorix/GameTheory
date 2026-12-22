import { describe, expect, it } from 'vitest'
import { ALL, apply, dealHands, newHand, pips, type Seat } from '@/modules/games/domino/rules'
import { simple } from '@/modules/games/domino/bot'
import { ladder } from '@/modules/games/domino/school/ladder'
import { look } from '@/modules/games/domino/school/coach'

const seeded = (s: number) => () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296)

it('las cifras de las lecciones de dominó son ciertas', () => {
  expect(pips(ALL)).toBe(168)
  expect(ALL.filter((t) => t.includes(5) || t.includes(2))).toHaveLength(13)
})

describe('escalera', () => {
  it('solo propone jugadas legales y le gana con claridad al azar', () => {
    const rnd = seeded(2)
    let w = 0
    let l = 0
    for (let g = 0; g < 1500; g++) {
      let s = newHand(dealHands(rnd), (g % 4) as Seat)
      while (!s.over) {
        const f = ladder(s)
        s = apply(s, s.turn % 2 ? (f.length ? f[Math.floor(rnd() * f.length)].move : null) : f[0]?.move ?? null)
      }
      if (s.over.team === 0) w++
      else if (s.over.team === 1) l++
    }
    expect(w / l).toBeGreaterThan(1.6)
  })
})

it('el entrenador no mira manos ajenas', () => {
  const rnd = seeded(6)
  for (let g = 0; g < 40; g++) {
    let s = newHand(dealHands(rnd), 0)
    while (!s.over) {
      if (s.turn === 0) {
        // Barajar entre los demás lo que tú no ves no debe cambiar nada.
        const pool = s.hands.slice(1).flat().reverse()
        const hands = [s.hands[0], ...s.hands.slice(1).map((h) => pool.splice(0, h.length))]
        expect(look({ ...s, hands })).toEqual(look(s))
      }
      s = apply(s, simple(s, rnd))
    }
  }
})

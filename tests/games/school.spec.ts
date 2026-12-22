import { describe, expect, it } from 'vitest'
import { ALL, apply, dealHands, legal, newHand, pips, sameMove, type Seat } from '@/modules/games/domino/rules'
import { simple } from '@/modules/games/domino/bot'
import { BRANCHES, IDEAS } from '@/modules/games/domino/school/framework'
import { MODULES, moduleById } from '@/modules/games/domino/school/modules'
import { makeDrill, type DrillKind } from '@/modules/games/domino/school/drills'
import { ladder } from '@/modules/games/domino/school/ladder'
import { look } from '@/modules/games/domino/school/coach'

const seeded = (s: number) => () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296)

describe('marco COMPA', () => {
  it('cinco letras, cuatro ideas por rama y cada idea lleva a un módulo', () => {
    expect(BRANCHES.map((b) => b.letter).join('')).toBe('COMPA')
    for (const b of BRANCHES) expect(b.ideas).toHaveLength(4)
    for (const i of IDEAS) expect(moduleById(i.module), i.id).toBeTruthy()
    expect(new Set(IDEAS.map((i) => i.id)).size).toBe(20)
  })
  it('las cifras de las lecciones son ciertas', () => {
    expect(pips(ALL)).toBe(168)
    expect(ALL.filter((t) => t.includes(5) || t.includes(2))).toHaveLength(13)
  })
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

describe('ejercicios', () => {
  const kinds = [...new Set(MODULES.flatMap((m) => m.drills))] as DrillKind[]
  it.each(kinds)('%s: bien formado y con respuesta', (kind) => {
    const rnd = seeded(kind.length * 31 + 5)
    let same = 0
    const n = 5
    for (let i = 0; i < n; i++) {
      const d = makeDrill(kind, rnd)
      if (d.kind === kind) same++
      if (d.options) {
        expect(new Set(d.options).size, d.q).toBe(d.options.length)
        expect(d.answer).toBeGreaterThanOrEqual(0)
        expect(d.answer).toBeLessThan(d.options.length)
        expect(d.why).toBeTruthy()
      } else {
        const l = legal(d.state!)
        expect(d.state!.turn).toBe(0)
        expect(d.good!.length).toBeGreaterThan(0)
        expect(d.good!.length).toBeLessThan(l.length)
        for (const m of l) expect(d.explain!(m).length).toBeGreaterThan(10)
        for (const g of d.good!) expect(l.some((m) => sameMove(m, g))).toBe(true)
      }
    }
    expect(same).toBe(n)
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

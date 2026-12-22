import { describe, expect, it } from 'vitest'
import { ALL, apply, dealHands, ends, legal, newHand, same, type DState, type Seat, type Tile } from '@/modules/games/domino/rules'
import { botMove, imagine, rate, simple } from '@/modules/games/domino/bot'
import { dominoAdapter, dominoLessons } from '@/modules/games/domino/adapter'
import { table } from '@/modules/games/domino/layout'
import concepts from '@/content/concepts.json'

const seeded = (s: number) => () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296)

describe('reglas del dominó', () => {
  it('28 fichas; la cadena siempre casa y toda mano termina', () => {
    expect(ALL).toHaveLength(28)
    const rnd = seeded(1)
    for (let g = 0; g < 200; g++) {
      let s = newHand(dealHands(rnd), 0)
      while (!s.over) {
        s = apply(s, simple(s, rnd))
        for (let k = 1; k < s.line.length; k++) expect(s.line[k - 1][1]).toBe(s.line[k][0])
      }
      expect(s.line.length + s.hands.flat().length).toBe(28)
    }
  })
  it('la primera mano sale con el doble seis y pasar solo vale sin jugada', () => {
    const s = newHand([[[6, 6], [1, 2]], [[3, 3]], [[4, 4]], [[5, 5]]], 0, true)
    expect(legal(s)).toEqual([{ tile: [6, 6], side: 'R' }])
    const t = apply(s, legal(s)[0])
    expect(legal(t)).toEqual([null])
    expect(apply(t, null).lacks[1][6]).toBe(true)
  })
  it('cuenta la capicúa y suma las fichas de todos los demás', () => {
    const s: DState = { ...newHand([[[1, 2]], [[6, 6]], [[3, 3]], [[0, 5]]], 0), line: [[1, 4], [4, 2]] }
    const t = apply(s, { tile: [1, 2], side: 'L' })
    expect(t.over).toMatchObject({ team: 0, capicua: true, points: 12 + 6 + 5 + 25 })
  })
  it('el tranque lo gana la pareja con menos puntos', () => {
    // El uno ya salió seis veces; falta [1,6], que cierra.
    const s: DState = { ...newHand([[[1, 6], [0, 0]], [[6, 6]], [[2, 2]], [[5, 5]]], 0), line: [[6, 0], [0, 1], [1, 2], [2, 3], [3, 1], [1, 1], [1, 4], [4, 5], [5, 1]] }
    const t = apply(s, { tile: [1, 6], side: 'L' })
    expect(ends(t)).toEqual([1, 1])
    expect(t.over).toMatchObject({ how: 'tranque', team: 0, points: 4 + 22 })
  })
})

describe('bots', () => {
  it('imaginan repartos que respetan los pases', () => {
    const rnd = seeded(5)
    for (let g = 0; g < 30; g++) {
      let s = newHand(dealHands(rnd), 0)
      while (!s.over) {
        const w = imagine(s, s.turn, rnd)
        w.forEach((h, k) => {
          expect(h).toHaveLength(s.hands[k].length)
          for (const t of h) expect(s.lacks[k][t[0]] || s.lacks[k][t[1]]).toBe(false)
        })
        expect(ALL.every((t: Tile) => [...w.flat(), ...s.line].filter((x) => same(x, t)).length === 1)).toBe(true)
        s = apply(s, simple(s, rnd))
      }
    }
  })
  it('imaginar repartos le gana a las reglas simples', () => {
    const rnd = seeded(9)
    let diff = 0
    for (let g = 0; g < 160; g++) {
      let s = newHand(dealHands(rnd), (g % 4) as Seat)
      while (!s.over) s = apply(s, s.turn % 2 ? simple(s, rnd) : botMove(s, 15, 0, rnd))
      if (s.over.team !== null) diff += (s.over.team === 0 ? 1 : -1) * s.over.points
    }
    expect(diff).toBeGreaterThan(0)
  })
})

describe('mesa', () => {
  it('las fichas no se pisan y las vecinas se tocan', () => {
    const rnd = seeded(4)
    for (let g = 0; g < 150; g++) {
      let s = newHand(dealHands(rnd), 0)
      while (!s.over) s = apply(s, simple(s, rnd))
      const { pieces } = table(s.line, s.anchor)
      expect(pieces).toHaveLength(s.line.length)
      const box = pieces.map((p) => [Math.min(p.a[0], p.b[0]) - 0.5, Math.min(p.a[1], p.b[1]) - 0.5, Math.max(p.a[0], p.b[0]) + 0.5, Math.max(p.a[1], p.b[1]) + 0.5])
      for (let i = 0; i < box.length; i++) for (let j = i + 1; j < box.length; j++) {
        const w = Math.min(box[i][2], box[j][2]) - Math.max(box[i][0], box[j][0])
        const h = Math.min(box[i][3], box[j][3]) - Math.max(box[i][1], box[j][1])
        expect(w > 0.01 && h > 0.01, `${JSON.stringify(s.line)} ${i} ${j}`).toBe(false)
        if (j === i + 1) expect(w > -0.01 && h > -0.01, `separadas ${JSON.stringify(s.line)} ${i} ${j}`).toBe(true)
      }
    }
  })
})

describe('lecciones de dominó', () => {
  const slugs = new Set(concepts.map((x) => x.slug))
  it('usan las 28 fichas, son legales y la jugada pedida es la mejor contando repartos', () => {
    const rnd = seeded(21)
    for (const l of dominoLessons) {
      let s = dominoAdapter.initial(l.setup)
      const all = [...s.line, ...s.hands.flat()]
      expect(ALL.every((t) => all.filter((x) => same(x, t)).length === 1) && all.length === 28, l.id).toBe(true)
      for (const p of l.steps) {
        if (p.ask) {
          expect(s.turn).toBe(0)
          expect(dominoAdapter.same(rate(s, 400, rnd)[0].move, p.move), `${l.id}: ${p.prompt}`).toBe(true)
        }
        s = dominoAdapter.apply(s, p.move)
        for (const x of p.concepts ?? []) expect(slugs.has(x), x).toBe(true)
      }
      expect(s.over?.team, l.id).toBe(0)
    }
  })
})

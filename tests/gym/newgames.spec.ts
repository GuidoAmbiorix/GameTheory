import { describe, expect, it } from 'vitest'
import concepts from '@/content/concepts.json'
import { AUCTION_LEVELS, auctionLevel, auctionStars, lot, profit, reference } from '@/modules/gym/logic/auction'
import { LIAR_LEVELS, atLeast, count, higher, liarLevel, liarMove, roll, truth, type Bid } from '@/modules/gym/logic/liar'
import { GYM } from '@/modules/gym/registry'
import { GYM_LESSONS } from '@/modules/gym/lessons'

const seeded = (s: number) => () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296)

describe('subasta', () => {
  it('ofertar la estimación pierde dinero y recortar el error gana, en todos los niveles', () => {
    const rnd = seeded(3)
    for (let k = 1; k <= AUCTION_LEVELS; k++) {
      let naive = 0
      let careful = 0
      for (let i = 0; i < 6000; i++) { const l = lot(k, rnd); naive += profit(l, l.mine); careful += reference(l, k) }
      if (auctionLevel(k).rivals > 1) expect(naive, `nivel ${k}`).toBeLessThan(0)
      expect(careful, `nivel ${k}`).toBeGreaterThan(0)
    }
  })
  it('las estrellas exigen ganancia', () => expect([auctionStars(0, 10), auctionStars(3, 10), auctionStars(6, 10), auctionStars(10, 10), auctionStars(4, -5)]).toEqual([0, 1, 2, 3, 3]))
})

describe('dados del mentiroso', () => {
  it('las probabilidades de la lección son correctas', () => {
    expect(atLeast(6, 1)).toBeCloseTo(0.665, 3)
    expect(atLeast(6, 2)).toBeCloseTo(0.263, 3)
    expect(truth([5, 5], 6, { n: 2, face: 5 })).toBe(1)
  })
  const match = (a: number, b: number, rnd: () => number) => {
    const n = 4
    const d = [roll(n, rnd), roll(n, rnd)]
    const said: number[][] = [[], []]
    let last: Bid | null = null
    let p = rnd() < 0.5 ? 0 : 1
    for (let i = 0; i < 100; i++) {
      const m = liarMove(d[p], n, last, said[1 - p], p ? b : a, rnd)
      if (!m) return count([...d[0], ...d[1]], last!.face) >= last!.n ? 1 - p : p
      expect(higher(m, last)).toBe(true)
      said[p].push(m.face)
      last = m
      p = 1 - p
    }
    throw new Error('no termina')
  }
  it('siempre termina y el nivel alto le gana al bajo', () => {
    const rnd = seeded(8)
    let top = 0
    for (let i = 0; i < 4000; i++) if (match(6, 1, rnd) === 0) top++
    expect(top / 4000).toBeGreaterThan(0.52)
    for (let k = 2; k <= LIAR_LEVELS; k++) expect(liarLevel(k).dice).toBeGreaterThanOrEqual(liarLevel(k - 1).dice)
  })
})

it('cada ejercicio tiene lección y conceptos reales', () => {
  const slugs = new Set(concepts.map((c) => c.slug))
  for (const g of GYM) {
    expect(GYM_LESSONS[g.id], g.id).toBeTruthy()
    for (const c of g.concepts) expect(slugs.has(c), c).toBe(true)
  }
})

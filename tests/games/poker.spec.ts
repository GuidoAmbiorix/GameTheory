import { describe, expect, it } from 'vitest'
import concepts from '@/content/concepts.json'
import { HAND_NAMES, handName, parse, score } from '@/modules/games/poker/cards'
import { act, deal, legal, net, randomDeal, type Hand } from '@/modules/games/poker/engine'
import { equity, kuhnMove, machineMove, review } from '@/modules/games/poker/ai'
import { pokerAdapter, pokerLessons } from '@/modules/games/poker/adapter'

const seeded = (s: number) => () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296)
const c = (s: string) => s.split(' ').map(parse)

describe('valor de las manos', () => {
  it('ordena las nueve categorías', () => {
    const hands = ['As Kd 9h 7c 4s 3d 2h', 'As Ad 9h 7c 4s 3d 2h', 'As Ad 9h 9c 4s 3d 2h', 'As Ad Ah 9c 4s 3d 2h', '5s 4d 3h 2c As Kd 9h', 'As Js 9s 7s 4s 3d 2h', 'As Ad Ah 9c 9s 3d 2h', 'As Ad Ah Ac 9s 3d 2h', '9s 8s 7s 6s 5s Ad Ah'].map(c)
    hands.forEach((h, k) => expect(handName(h)).toBe(HAND_NAMES[k]))
    for (let k = 1; k < hands.length; k++) expect(score(hands[k])).toBeGreaterThan(score(hands[k - 1]))
  })
  it('desempata por la carta siguiente y reconoce empates', () => {
    expect(score(c('As Ad Kh 7c 4s'))).toBeGreaterThan(score(c('Ah Ac Qh 7d 4d')))
    expect(score(c('6s 5d 4h 3c 2s'))).toBeGreaterThan(score(c('5s 4d 3h 2c As')))
    expect(score(c('Ts Jd Qh Kc As 2d 3h'))).toBe(score(c('Ts Jd Qh Kc As 4d 5h')))
  })
})

describe('motor', () => {
  it('las fichas suman cero y el botón habla después desde el flop', () => {
    const rnd = seeded(2)
    for (let k = 0; k < 400; k++) {
      let h = randomDeal(k % 2 ? 'kuhn' : 'holdem', 0, rnd)
      while (!h.over) {
        if (h.street > 0 && h.acted === 0) expect(h.turn).toBe(1)
        const l = legal(h)
        h = act(h, l[Math.floor(rnd() * l.length)])
      }
      expect(net(h, 0) + net(h, 1)).toBe(0)
      if (h.over.how === 'show') expect(h.put[0]).toBe(h.put[1])
    }
  })
})

describe('rivales', () => {
  it('en equilibrio, quien empieza en Kuhn pierde 1/18 por mano', () => {
    const rnd = seeded(7)
    let sum = 0
    const N = 120000
    for (let k = 0; k < N; k++) {
      let h = randomDeal('kuhn', 0, rnd)
      while (!h.over) h = act(h, kuhnMove(h, 2, rnd))
      sum += net(h, 0)
    }
    expect(sum / N).toBeCloseTo(-1 / 18, 1)
    expect(Math.abs(sum / N + 1 / 18)).toBeLessThan(0.015)
  })
  it('AA gana a una mano al azar cerca del 85 %', () => {
    const h = deal('holdem', [c('As Ah'), c('7d 2c')], c('3s 9d Jh 4c 5d'), 0)
    expect(Math.abs(equity(h, 0, 4000, 0, seeded(3)) - 0.85)).toBeLessThan(0.04)
  })
  it('el nivel más alto le gana al más bajo', () => {
    const rnd = seeded(11)
    let sum = 0
    for (let k = 0; k < 1000; k++) {
      const top = (k % 2) as 0 | 1
      let h: Hand = randomDeal('holdem', top, rnd)
      while (!h.over) h = act(h, machineMove(h, h.turn === top ? 4 : 0, rnd))
      sum += net(h, top)
    }
    expect(sum).toBeGreaterThan(0)
  })
  it('la revisión señala lo dominado', () => {
    const h = act(deal('kuhn', [c('Ks'), c('Js')], [], 1), 'raise')
    expect(review(h, 'call')?.good).toBe(false)
    expect(review(h, 'fold')?.good).toBe(true)
  })
})

describe('lecciones de póker', () => {
  const slugs = new Set(concepts.map((x) => x.slug))
  it('son legales, preguntan solo en tu turno y enlazan conceptos reales', () => {
    for (const l of pokerLessons) {
      let h = pokerAdapter.initial(l.setup)
      for (const s of l.steps) {
        if ('a' in s.move) expect(legal(h), `${l.id}: ${s.text}`).toContain(s.move.a)
        else expect(h.over, `${l.id}: ${s.text}`).toBeTruthy()
        if (s.ask) expect(h.turn, `${l.id}: ${s.prompt}`).toBe(h.hero)
        h = pokerAdapter.apply(h, s.move)
        for (const x of s.concepts ?? []) expect(slugs.has(x), x).toBe(true)
      }
      expect(h.over, l.id).toBeTruthy()
    }
  })
})

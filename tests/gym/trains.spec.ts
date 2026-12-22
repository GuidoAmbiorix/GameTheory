import { describe, expect, it } from 'vitest'
import concepts from '@/content/concepts.json'
import { COLOR_LEVELS, RailSim, colorLevel, ideaLevel, layout, makeTree, requiredSwitches, starsFor } from '@/modules/gym/trains/engine'
import { PACKS } from '@/modules/gym/trains/ideas'
import { progressOf, tierOf } from '@/modules/games/progress'
import type { GameRecordRow } from '@/db/database'

const seeded = (s: number) => () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296)

describe('red de vías', () => {
  it('cabe en cada nivel, sin cruces y con todas las estaciones', () => {
    for (const vertical of [false, true]) for (let k = 1; k <= COLOR_LEVELS; k++) for (let s = 0; s < 3; s++) {
      const n = colorLevel(k).stations
      const t = makeTree(n, { vertical, rnd: seeded(s * 97 + k) })
      expect(t.stations).toHaveLength(n)
      expect(t.switches).toHaveLength(n - 1)
      for (const x of t.switches) expect(t.nodes[x].children).toHaveLength(2)
      // Ninguna casilla la usan dos vías; los nodos solo comparten su propia casilla.
      const seen = new Set<string>()
      for (const x of t.nodes) for (const c of x.path.slice(x.parent < 0 ? 0 : 1)) {
        expect(seen.has(c.join()), c.join()).toBe(false)
        seen.add(c.join())
      }
    }
  })
  it('cabe también con rótulos', () => {
    for (const vertical of [false, true]) for (let n = 3; n <= 8; n++) expect(makeTree(n, { vertical, labels: true, rnd: seeded(n) }).stations).toHaveLength(n)
  })
  it('en un móvil los cambios quedan separados para el dedo', () => {
    const t = makeTree(16, { vertical: true, rnd: seeded(4) })
    const g = layout(t, 320)
    const near = Math.min(...t.switches.flatMap((a) => t.switches.filter((b) => b !== a).map((b) => Math.hypot(g.pos[a].x - g.pos[b].x, g.pos[a].y - g.pos[b].y))))
    expect(near).toBeGreaterThan(40)
  })
  it('las vías son continuas de un tramo al siguiente', () => {
    const t = makeTree(10, { rnd: seeded(8) })
    const g = layout(t, 800)
    for (const s of t.switches) for (const c of t.nodes[s].children) {
      const a = g.edges[s]!
      const b = g.edges[c]!
      expect(Math.hypot(a.xs[a.xs.length - 1] - b.xs[0], a.ys[a.ys.length - 1] - b.ys[0])).toBeLessThan(0.01)
    }
  })
})

describe('simulación', () => {
  const run = (level: number, play: boolean) => {
    const rnd = seeded(5 + level)
    const cfg = colorLevel(level)
    const t = makeTree(cfg.stations, { rnd })
    const sim = new RailSim(t, layout(t, 800), cfg, rnd)
    for (let k = 0; k < 60 * 400 && !sim.done; k++) {
      if (play) for (const tr of sim.trains) {
        const at = tr.route[tr.route.length - 1]
        const need = requiredSwitches(t, tr.target).find((r) => r.node === at)
        if (need && sim.geo.edges[at]!.len - tr.d < 8 && sim.state[at] !== need.branch) sim.toggle(at)
      }
      sim.update(1 / 60, () => {}, () => {})
    }
    return sim
  }
  it('todos los niveles se pueden completar sin fallos', () => {
    for (let k = 1; k <= COLOR_LEVELS; k++) {
      const s = run(k, true)
      expect(s.done).toBe(true)
      expect(s.missed, `nivel ${k}`).toBe(0)
      expect(s.correct).toBe(colorLevel(k).total)
    }
  })
  it('sin tocar nada no se supera', () => expect(starsFor(run(5, false).missed)).toBe(0))
  it('la dificultad sube en cada nivel', () => {
    for (let k = 2; k <= COLOR_LEVELS; k++) {
      expect(colorLevel(k).stations).toBeGreaterThan(colorLevel(k - 1).stations)
      expect(colorLevel(k).every).toBeLessThan(colorLevel(k - 1).every)
    }
    expect(ideaLevel(4, false).stations).toBe(6)
    expect(ideaLevel(5, true).stations).toBe(8)
  })
})

describe('niveles y estrellas', () => {
  const row = (data: Record<string, number>, result: 'win' | 'loss' = 'win') => ({ id: Math.random() + '', game: 'trenes', kind: 'match', ref: '', result, difficulty: 1, at: '', data }) as GameRecordRow
  it('guarda la mejor marca, separa recorridos y abre el siguiente', () => {
    const p = progressOf([row({ level: 1, stars: 2 }), row({ level: 1, stars: 1 }), row({ level: 2, stars: 0 }, 'loss'), row({ level: 2, stars: 3, track: 1 })], 14)
    expect([...p.stars]).toEqual([[1, 2]])
    expect(p.open).toBe(2)
  })
  it('contra la máquina, cada victoria suma una estrella', () => {
    const p = progressOf([row({ level: 1 }), row({ level: 1 }), row({ level: 1 }, 'loss')], 10)
    expect(p.stars.get(1)).toBe(2)
  })
  it('traduce niveles a dificultad de XP', () => expect([1, 3, 6, 10].map((k) => tierOf(k, 10))).toEqual([1, 2, 3, 4]))
})

describe('ideas de los libros', () => {
  it('cada estación existe en el glosario y tiene casos únicos y cortos', () => {
    const slugs = new Set(concepts.map((c) => c.slug))
    const all = PACKS.flatMap((p) => p.stations)
    for (const s of all) {
      expect(slugs.has(s.slug), s.slug).toBe(true)
      expect(s.cases).toHaveLength(4)
      for (const c of s.cases) expect(c.length, c).toBeLessThanOrEqual(80)
    }
    const cases = all.flatMap((s) => s.cases)
    expect(new Set(cases).size).toBe(cases.length)
  })
})

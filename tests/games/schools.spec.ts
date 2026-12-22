import { Chess } from 'chess.js'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { SCHOOLS } from '@/modules/school/registry'
import { ideasOf, makeDrill, moduleOf, type School } from '@/modules/school/types'
import { GAMES } from '@/modules/games/registry'
import { GYM } from '@/modules/gym/registry'
import { legal as dominoLegal } from '@/modules/games/domino/rules'
import { legal as pokerLegal } from '@/modules/games/poker/engine'
import { legalMoves } from '@/modules/games/nim/rules'
import { toName } from '@/modules/games/hex/rules'

// La figura solo dibuja; sus iconos tardan medio minuto en cargar fuera del empaquetador.
vi.mock('@/modules/gym/schools/figs/FlashFig.vue', () => ({ default: {} }))

const seeded = (s: number) => () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296)

/** Todas las jugadas posibles sobre la figura de un ejercicio. */
function movesOf(id: string, fig: any): unknown[] {
  if (id === 'chess') return new Chess(fig.fen).moves({ verbose: true }).map((m) => m.lan)
  if (id === 'domino') return dominoLegal(fig.state)
  if (id === 'poker') return pokerLegal(fig.hand).map((a) => ({ a }))
  if (id === 'nim') return legalMoves({ heaps: fig.heaps, turn: 0 })
  return fig.state.cells.flatMap((v: number, i: number) => (v ? [] : [toName(i, fig.state.n)]))
}

it('cada juego y cada ejercicio del gimnasio tiene su escuela', () => {
  expect(SCHOOLS.map((s) => s.id).sort()).toEqual([...GAMES, ...GYM].map((g) => g.id).sort())
})

describe.each(SCHOOLS)('escuela $id', (entry) => {
  let s: School
  beforeAll(async () => { s = (await entry.load()).default }, 30000)

  it('método, mapa y módulos encajan', () => {
    expect([s.id, s.name, s.word]).toEqual([entry.id, entry.name, entry.word])
    expect(s.branches.map((b) => b.letter).join('')).toBe(s.word)
    expect([4, 5]).toContain(s.branches.length)
    const ideas = ideasOf(s)
    expect(ideas.length).toBeGreaterThanOrEqual(10)
    expect(new Set(ideas.map((i) => i.id)).size).toBe(ideas.length)
    for (const i of ideas) {
      expect(moduleOf(s, i.module), `${i.id} → ${i.module}`).toBeTruthy()
      expect(i.title.length, i.title).toBeLessThanOrEqual(35)
    }
    expect(new Set(s.modules.map((m) => m.id)).size).toBe(s.modules.length)
    for (const m of s.modules) { expect(m.steps.length, m.id).toBeGreaterThan(1); expect(m.drills.length, m.id).toBeGreaterThan(0) }
    if (s.id === 'chess') for (const m of s.modules) for (const x of m.steps) if (x.fig) expect(() => new Chess((x.fig as { fen: string }).fen), x.text).not.toThrow()
  })

  it('los ejercicios están bien formados y siempre se pueden acertar y fallar', () => {
    const rnd = seeded(entry.id.length * 97 + 3)
    const slow: string[] = []
    for (const kind of new Set(s.modules.flatMap((m) => m.drills))) {
      const t = performance.now()
      const n = ['domino', 'chess', 'hex', 'poker'].includes(s.id) ? 8 : 40
      const right = new Set<number>()
      for (let i = 0; i < n; i++) {
        const d = makeDrill(s, kind, rnd)
        const at = `${s.id}/${kind}: ${d.q}`
        expect(d.kind, at).toBe(kind)
        expect(`${d.q}${d.why ?? ''}${d.options ?? ''}`, at).not.toMatch(/undefined|NaN|null|Infinity/)
        if (d.options) {
          expect(d.options.length, at).toBeGreaterThan(1)
          expect(new Set(d.options).size, at).toBe(d.options.length)
          expect(d.options[d.answer!], at).toBeTruthy()
          expect(d.why, at).toBeTruthy()
          right.add(d.answer!)
        } else {
          const r = movesOf(s.id, d.fig).map((m) => d.judge!(m))
          expect(r.some((x) => x.good), at).toBe(true)
          expect(r.some((x) => !x.good), at).toBe(true)
          for (const x of r) expect(x.text, at).not.toMatch(/undefined|NaN|null|Infinity/)
        }
      }
      if (right.size) expect(right.size, `${kind}: la respuesta correcta cae siempre en el mismo sitio`).toBeGreaterThan(1)
      const ms = (performance.now() - t) / n
      if (ms > 250) slow.push(`${kind} ${Math.round(ms)} ms`)
    }
    if (slow.length) console.log(entry.id, 'lentos:', slow.join(', '))
  }, 60000)
})

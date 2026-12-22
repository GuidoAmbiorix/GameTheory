import { describe, expect, it } from 'vitest'
import { KINDS, bestRow, dominantCol, dominantRow, makePuzzle, nashCells, nextLimit, type Grid } from '@/modules/gym/logic/matrix'
import { compareDays, median, stepStair, summarizeReactions } from '@/modules/gym/logic/stats'
import { RULES, START, consistent, optionsFor } from '@/modules/gym/logic/rules246'
import { STRATEGIES, bestScore, posterior, reply, score, type Act, type Round } from '@/modules/gym/logic/dilemma'
import { brier, pickQuestions, table, toData } from '@/modules/gym/logic/calibration'
import { QUESTIONS } from '@/modules/gym/logic/questions'

const seeded = (s: number) => () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296)

describe('Relámpago', () => {
  it('reconoce el dilema del prisionero', () => {
    const a: Grid = [[3, 0], [5, 1]]
    const b: Grid = [[3, 5], [0, 1]]
    expect(dominantRow(a)).toBe(1)
    expect(dominantCol(b)).toBe(1)
    expect(nashCells(a, b)).toEqual([[1, 1]])
  })
  it('las respuestas son correctas y todas las opciones salen', () => {
    const rnd = seeded(3)
    for (const kind of KINDS) {
      const seen = new Set<number>()
      for (let i = 0; i < 300; i++) {
        const p = makePuzzle(kind, rnd)
        seen.add(p.answer)
        if (kind === 'respuesta') expect(p.answer).toBe(bestRow(p.a, p.col!))
        if (kind === 'dominante') expect(p.answer).toBe(dominantRow(p.a) ?? 2)
        if (kind === 'rival') expect(p.answer).toBe(bestRow(p.a, dominantCol(p.b)!))
        if (kind === 'nash') {
          const n = nashCells(p.a, p.b)
          expect(n.length).toBeLessThan(2)
          expect(p.answer).toBe(n.length ? n[0][0] * 2 + n[0][1] : 4)
        }
      }
      expect(seen.size).toBe(makePuzzle(kind, rnd).options.length)
    }
  })
  it('el tiempo se adapta dentro de los límites', () => {
    expect(nextLimit(10000, true)).toBe(9000)
    expect(nextLimit(1500, true)).toBe(1500)
    expect(nextLimit(19000, false)).toBe(20000)
  })
})

describe('medidas', () => {
  it('mediana, escalera y lapsos', () => {
    expect(median([3, 1, 2])).toBe(2)
    expect(median([1, 2, 3, 4])).toBe(2.5)
    let s = { value: 100, streak: 0 }
    s = stepStair(s, true, 16, 500)
    expect(s.value).toBe(100)
    s = stepStair(s, true, 16, 500)
    expect(s.value).toBe(72)
    expect(stepStair(s, false, 16, 500).value).toBeCloseTo(100.8)
    expect(summarizeReactions([250, 300, 355, 600], 1)).toEqual({ median: 328, lapses: 2, falseStarts: 1, n: 4 })
  })
  it('compara días solo con datos suficientes', () => {
    const rows = [{ h: 8, v: 280 }, { h: 8, v: 290 }, { h: 5, v: 340 }, { h: 5, v: 350 }, { h: 5, v: 360 }]
    expect(compareDays(rows, (r) => r.v, (r) => r.h >= 7)).toBeNull()
    expect(compareDays([...rows, { h: 7, v: 300 }], (r) => r.v, (r) => r.h >= 7)).toEqual({ yes: 290, no: 350, nYes: 3, nNo: 3 })
  })
})

describe('Regla oculta', () => {
  it('2-4-6 cumple todas las reglas', () => expect(RULES.filter((r) => !r.test(START))).toEqual([]))
  it('cada par de reglas se puede distinguir con una prueba', () => {
    const range = [-3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 12]
    for (const r of RULES) for (const q of RULES) {
      if (r.id >= q.id) continue
      const found = range.some((a) => range.some((b) => range.some((c) => r.test([a, b, c]) !== q.test([a, b, c]))))
      expect(found, `${r.id} / ${q.id}`).toBe(true)
    }
  })
  it('confirmar no descarta; buscar el no, sí', () => {
    const r = RULES[0]
    expect(consistent([{ t: [8, 10, 12], ok: true }]).length).toBeGreaterThan(8)
    expect(consistent([{ t: [1, 2, 4], ok: true }, { t: [6, 4, 2], ok: false }, { t: [-5, -4, 1], ok: true }]).map((x) => x.id)).toContain(r.id)
    const o = optionsFor(r, [], seeded(1))
    expect(o).toHaveLength(6)
    expect(o).toContain(r)
  })
})

describe('Dilema repetido', () => {
  const by = (id: string) => STRATEGIES.find((s) => s.id === id)!
  const play = (id: string, mine: Act[]) => mine.reduce<Round[]>((rs, m) => [...rs, { mine: m, theirs: reply(by(id), rs, 0) }], [])
  const seen = (id: string, mine: string) => play(id, [...mine] as Act[]).map((r) => r.theirs).join('')
  it('cada estrategia juega como dice', () => {
    expect(seen('espejo', 'CDCC')).toBe('CCDC')
    expect(seen('recelosa', 'CCDC')).toBe('DCCD')
    expect(seen('rencor', 'CDCCC')).toBe('CCDDD')
    expect(seen('paciente', 'DCDDC')).toBe('CCCCD')
    expect(seen('pavlov', 'DDC')).toBe('CDC')
  })
  it('la mejor respuesta es la conocida', () => {
    expect(bestScore(by('santa'), 10, 0)).toBe(50)
    expect(bestScore(by('traidora'), 10, 0)).toBe(10)
    expect(bestScore(by('espejo'), 10, 0)).toBe(32) // cooperar 9 y traicionar la última
    expect(bestScore(by('azar'), 10, 0)).toBe(30)
    expect(score(play('espejo', [...'CCCCCCCCCD'] as Act[]))).toBe(32)
  })
  it('Bayes: cooperar siempre no distingue; una traición sí', () => {
    const pool = ['santa', 'traidora', 'espejo'].map(by)
    expect(posterior(pool, play('espejo', ['C', 'C', 'C']), 0)[0].p).toBeCloseTo(0.5)
    const p = posterior(pool, play('espejo', ['D', 'C']), 0)
    expect(p[0].s.id).toBe('espejo')
    expect(p[0].p).toBe(1)
  })
})

describe('Calibración', () => {
  it('Brier y tabla', () => {
    const xs = [{ id: 'a', conf: 100, ok: true }, { id: 'b', conf: 100, ok: false }, { id: 'c', conf: 50, ok: true }]
    expect(brier(xs)).toBeCloseTo((0 + 1 + 0.25) / 3)
    expect(table([toData(xs), toData(xs)])).toEqual([{ conf: 50, n: 2, hit: 100 }, { conf: 100, n: 4, hit: 50 }])
  })
  it('prioriza preguntas no vistas y no repite ids', () => {
    expect(new Set(QUESTIONS.map((q) => q.id)).size).toBe(QUESTIONS.length)
    const seen = QUESTIONS.slice(0, QUESTIONS.length - 10).map((q) => q.id)
    expect(pickQuestions(seen).every((q) => !seen.includes(q.id))).toBe(true)
  })
})

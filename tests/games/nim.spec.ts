import { describe, expect, it } from 'vitest'
import { apply, initial, isLegal, legalMoves, nimSum, winner, winningMove, type NimState } from '@/modules/games/nim/rules'
import { NIM_LEVELS, aiMove, deal } from '@/modules/games/nim/ai'
import { nimAdapter, nimLessons } from '@/modules/games/nim/adapter'

function seeded(seed: number) {
  return () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296)
}

describe('reglas de Nim', () => {
  it('calcula la suma nim', () => {
    expect(nimSum([3, 4, 5])).toBe(2)
    expect(nimSum([1, 2, 3])).toBe(0)
  })
  it('rechaza jugadas ilegales', () => {
    const s = initial([3, 0])
    expect(isLegal(s, { heap: 1, take: 1 })).toBe(false)
    expect(isLegal(s, { heap: 0, take: 4 })).toBe(false)
    expect(() => apply(s, { heap: 0, take: 0 })).toThrow()
  })
  it('gana quien quita la última', () => {
    let s: NimState = initial([1])
    s = apply(s, { heap: 0, take: 1 })
    expect(winner(s)).toBe(0)
  })
  it('la jugada ganadora deja la suma nim en 0', () => {
    const m = winningMove(initial([3, 4, 5]))!
    expect(nimSum(apply(initial([3, 4, 5]), m).heaps)).toBe(0)
    expect(winningMove(initial([1, 2, 3]))).toBeNull()
  })
})

describe('IA de Nim', () => {
  it('en experto gana siempre desde una posición N', () => {
    const rnd = seeded(7)
    for (let g = 0; g < 200; g++) {
      const heaps = Array.from({ length: 2 + Math.floor(rnd() * 3) }, () => 1 + Math.floor(rnd() * 7))
      let s = initial(heaps)
      if (nimSum(heaps) === 0) continue
      // La IA es el jugador 0 (empieza en posición N); el rival juega al azar.
      while (winner(s) === null) {
        s = apply(s, s.turn === 0 ? aiMove(s, 0, rnd) : legalMoves(s)[Math.floor(rnd() * legalMoves(s).length)])
      }
      expect(winner(s)).toBe(0)
    }
  })
})

describe('niveles de Nim', () => {
  it('siempre reparten una partida que puedes ganar', () => {
    const rnd = seeded(3)
    for (let k = 1; k <= NIM_LEVELS; k++) for (const first of [true, false]) expect(nimSum(deal(k, first, rnd)) !== 0).toBe(first)
  })
})

describe('lecciones de Nim', () => {
  it('todas las jugadas son legales', () => {
    for (const l of nimLessons) {
      let s = nimAdapter.initial(l.setup)
      for (const step of l.steps) {
        expect(isLegal(s, step.move), `${l.id}: ${JSON.stringify(step.move)}`).toBe(true)
        s = nimAdapter.apply(s, step.move)
      }
    }
  })
})

describe('contenido de las lecciones de Nim', () => {
  it('cada jugada pedida deja la suma nim en 0 (es la jugada ganadora)', () => {
    for (const l of nimLessons) {
      let s = nimAdapter.initial(l.setup)
      for (const step of l.steps) {
        const after = nimAdapter.apply(s, step.move)
        if (step.ask) expect(nimSum(after.heaps), `${l.id}: ${JSON.stringify(step.move)}`).toBe(0)
        s = after
      }
    }
  })
})

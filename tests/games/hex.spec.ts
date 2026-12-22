import { describe, expect, it } from 'vitest'
import { fromName, initial, isLegal, neighbors, play, winner, type HexState } from '@/modules/games/hex/rules'
import { bestMove } from '@/modules/games/hex/mcts'
import { hexAdapter, hexLessons } from '@/modules/games/hex/adapter'

const at = (s: HexState, ...names: string[]) => names.reduce((st, nm) => play(st, fromName(nm, st.n)), s)

describe('reglas de Hex', () => {
  it('cada casilla interior tiene seis vecinas', () => {
    expect(neighbors(fromName('b2', 3), 3).sort()).toEqual([1, 2, 3, 5, 6, 7])
  })
  it('detecta la conexión de Rojo arriba-abajo y de Azul izquierda-derecha', () => {
    const red: HexState = { n: 3, cells: [0, 1, 0, 0, 1, 0, 1, 0, 0], turn: 2 }
    expect(winner(red)).toBe(1)
    const blue: HexState = { n: 3, cells: [0, 0, 0, 2, 2, 2, 0, 0, 0], turn: 1 }
    expect(winner(blue)).toBe(2)
    const none: HexState = { n: 3, cells: [1, 0, 0, 0, 0, 0, 0, 0, 1], turn: 2 }
    expect(winner(none)).toBeNull()
  })
  it('rechaza casillas ocupadas', () => {
    const s = at(initial(3), 'b2')
    expect(isLegal(s, fromName('b2', 3))).toBe(false)
  })
})

describe('IA de Hex', () => {
  it('gana en una jugada cuando puede', () => {
    // Rojo tiene b1, b2, b3 menos b3: falta una casilla para unir.
    const s: HexState = { n: 4, cells: Array(16).fill(0), turn: 1 }
    for (const nm of ['b1', 'b2', 'b3']) s.cells[fromName(nm, 4)] = 1
    s.cells[fromName('a1', 4)] = 2
    s.cells[fromName('d1', 4)] = 2
    s.cells[fromName('a2', 4)] = 2
    const m = bestMove(s.cells, 4, 1, 200)
    expect(winner(play(s, m))).toBe(1)
  })
  it('bloquea a Azul cuando está a una casilla de ganar', () => {
    // Azul tiene a2, b2, c2; le falta d2.
    const s: HexState = { n: 4, cells: Array(16).fill(0), turn: 1 }
    for (const nm of ['a2', 'b2', 'c2']) s.cells[fromName(nm, 4)] = 2
    s.cells[fromName('a1', 4)] = 1
    s.cells[fromName('b1', 4)] = 1
    s.cells[fromName('d1', 4)] = 1
    // Con d1 de Rojo, a Azul solo le sirve d2: hay que taparla.
    expect(bestMove(s.cells, 4, 1, 300)).toBe(fromName('d2', 4))
  })
})

describe('lecciones de Hex', () => {
  it('son legales y terminan con la victoria de Rojo', () => {
    for (const l of hexLessons) {
      let s = hexAdapter.initial(l.setup)
      for (const step of l.steps) {
        expect(isLegal(s, fromName(step.move, s.n)), `${l.id}: ${step.move}`).toBe(true)
        s = hexAdapter.apply(s, step.move)
      }
      expect(winner(s), l.id).toBe(1)
    }
  })
})

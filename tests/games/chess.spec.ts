import { describe, expect, it } from 'vitest'
import { Chess } from 'chess.js'
import concepts from '@/content/concepts.json'
import { chessAdapter, chessLessons, spanish } from '@/modules/games/chess/adapter'
import { parseInfo, showScore } from '@/modules/games/chess/engine'
import { CHESS_LEVELS, chessLevel } from '@/modules/games/chess/levels'

describe('protocolo del motor', () => {
  it('lee variantes, mates y descarta cotas', () => {
    expect(parseInfo('info depth 12 seldepth 16 multipv 2 score cp -35 nodes 9 nps 1 time 3 pv e7e5 g1f3')).toEqual({ pv: 2, line: { score: -35, moves: ['e7e5', 'g1f3'] } })
    expect(parseInfo('info depth 5 multipv 1 score mate 3 nodes 1 pv d1h5')?.line.score).toBe(99997)
    expect(parseInfo('info depth 5 multipv 1 score cp 20 lowerbound nodes 1 pv d1h5')).toBeNull()
    expect(parseInfo('info string NNUE')).toBeNull()
  })
  it('muestra la ventaja desde las blancas', () => {
    expect(showScore(150, 'w')).toBe('+1,5')
    expect(showScore(150, 'b')).toBe('−1,5')
    expect(showScore(99997, 'b')).toBe('−M3')
  })
})

describe('niveles', () => {
  it('cada nivel es al menos tan fuerte como el anterior', () => {
    for (let k = 2; k <= CHESS_LEVELS; k++) {
      const [a, b] = [chessLevel(k - 1), chessLevel(k)]
      expect(b.skill >= a.skill && b.depth >= a.depth && b.slip <= a.slip).toBe(true)
    }
  })
})

describe('lecciones de ajedrez', () => {
  const slugs = new Set(concepts.map((c) => c.slug))
  it('son legales y terminan como la partida real', () => {
    const end: Record<string, string> = {}
    for (const l of chessLessons) {
      let s = chessAdapter.initial(l.setup)
      for (const p of l.steps) {
        if (p.ask) expect(new Chess(s.fen).turn(), `${l.id} ${p.move}`).toBe(s.hero)
        s = chessAdapter.apply(s, p.move)
        for (const c of p.concepts ?? []) expect(slugs.has(c), c).toBe(true)
      }
      end[l.id] = s.fen
    }
    expect(new Chess(end.opera).isCheckmate()).toBe(true)
    expect(new Chess(end.inmortal).isCheckmate()).toBe(true)
  })
  it('usa notación española', () => {
    expect(spanish('Nbxd7+')).toBe('Cbxd7+')
    expect(spanish('e8=Q#')).toBe('e8=D#')
    expect(spanish('O-O')).toBe('O-O')
  })
})

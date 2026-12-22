import { Chess } from 'chess.js'
import type { GameAdapter, Lesson } from '../types'
import lessons from './lessons.json'

/** Jugada en coordenadas: «e2e4», «e7e8q». */
export type CMove = string
export interface CState { fen: string; last?: [string, string]; hero: 'w' | 'b' }

export const split = (m: CMove) => ({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] })
/** Notación española: rey, dama, torre, alfil y caballo. */
export const spanish = (san: string) => san.replace(/[KQRBN]/g, (c) => ({ K: 'R', Q: 'D', R: 'T', B: 'A', N: 'C' })[c]!)

export const chessAdapter: GameAdapter<CState, CMove> = {
  initial: (s) => { const x = s as { fen?: string; hero?: 'w' | 'b' } | undefined; return { fen: x?.fen ?? new Chess().fen(), hero: x?.hero ?? 'w' } },
  apply: (s, m) => { const c = new Chess(s.fen); c.move(split(m)); return { fen: c.fen(), last: [m.slice(0, 2), m.slice(2, 4)], hero: s.hero } },
  same: (a, b) => a === b,
  label: (m, s) => { const c = new Chess(s.fen); const n = c.moveNumber(); const w = c.turn() === 'w'; return `${n}${w ? '.' : '…'} ${spanish(c.move(split(m)).san)}` },
}
export const chessLessons = lessons as unknown as Lesson<CMove>[]

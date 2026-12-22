import type { GameAdapter, Lesson } from '../types'
import { apply, ends, newHand, sameMove, type DMove, type DState, type Seat, type Tile } from './rules'
import lessons from './lessons.json'

export interface DominoSetup { hands: Tile[][]; line: Tile[]; anchor: number; turn: Seat }
const WHO = ['Tú', 'Rival der.', 'Compañero', 'Rival izq.']

export const dominoAdapter: GameAdapter<DState, DMove> = {
  initial: (x) => { const s = x as DominoSetup; return { ...newHand(s.hands, s.turn), line: s.line, anchor: s.anchor } },
  apply,
  same: sameMove,
  label: (m, s) => `${WHO[s.turn]}: ${m ? `${m.tile.join('·')}${ends(s) ? ` en el ${ends(s)![m.side === 'L' ? 0 : 1]}` : ''}` : 'pasa'}`,
}
export const dominoLessons = lessons as unknown as Lesson<DMove>[]

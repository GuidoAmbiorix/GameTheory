import type { GameAdapter, Lesson } from '../types'
import { fromName, initial, play, toName, type HexState } from './rules'
import lessons from './lessons.json'

/** Las jugadas de Hex viajan como nombre de casilla («c3»). */
export const hexAdapter: GameAdapter<HexState, string> = {
  initial: (setup) => initial((setup as { n: number }).n),
  apply: (s, m) => play(s, fromName(m, s.n)),
  same: (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase(),
  label: (m, before) => `${before.turn === 1 ? 'Rojo' : 'Azul'} ${toName(fromName(m, before.n), before.n)}`,
}

export const hexLessons = lessons as Lesson<string>[]

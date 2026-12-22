import type { GameAdapter, Lesson } from '../types'
import { parse } from './cards'
import { act, actionName, deal, type Action, type Hand, type Kind } from './engine'
import lessons from './lessons.json'

export interface HandSetup { kind: Kind; hole: [string, string]; board?: string; hero: 0 | 1 }
/** Una apuesta, o repartir la mano siguiente dentro de la misma lección. */
export type PokerMove = { a: Action } | { deal: HandSetup }

const cards = (s = '') => s.split(' ').filter(Boolean).map(parse)
export const setupHand = (s: HandSetup): Hand => deal(s.kind, [cards(s.hole[0]), cards(s.hole[1])], cards(s.board), s.hero)

export const pokerAdapter: GameAdapter<Hand, PokerMove> = {
  initial: (s) => setupHand(s as HandSetup),
  apply: (h, m) => ('deal' in m ? setupHand(m.deal) : act(h, m.a)),
  same: (x, y) => 'a' in x && 'a' in y && x.a === y.a,
  label: (m, h) => ('deal' in m ? 'Mano nueva' : `${h.turn === h.hero ? 'Tú' : 'Rival'}: ${actionName(h, m.a)}`),
}
export const pokerLessons = lessons as unknown as Lesson<PokerMove>[]

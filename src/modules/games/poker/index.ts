import type { GameDef } from '../types'
import { pokerAdapter, pokerLessons } from './adapter'
import { KUHN_STYLES, POKER_LEVELS, pokerLevel } from './ai'
import PokerBoard from './PokerBoard.vue'
import PokerPlay from './PokerPlay.vue'

const READS = ['Paga casi todo y no farolea.', 'Paga de más y farolea poco.', 'Empieza a leer tus apuestas.', 'Calcula el precio y lee tus apuestas.', 'Farolea con criterio.', 'Casi no se equivoca al calcular.', 'Calcula sin error y farolea en proporción.']
const def: GameDef = {
  id: 'poker',
  name: 'Póker',
  tagline: 'Faroles con matemática',
  trains: 'Decidir con información oculta: valor esperado, precio del pozo y faroles en la proporción que nadie puede explotar.',
  concepts: ['estrategia-mixta', 'valor-esperado', 'informacion-imperfecta'],
  adapter: pokerAdapter,
  lessons: pokerLessons,
  Board: PokerBoard,
  Play: PokerPlay,
  levels: POKER_LEVELS,
  hint: (k) => { const l = pokerLevel(k); return l.kind === 'kuhn' ? `Kuhn, ${l.hands} manos. Rival ${KUHN_STYLES[l.style].name.toLowerCase()}: ${KUHN_STYLES[l.style].tip}.` : `Hold'em, ${l.hands} manos. ${READS[l.style]}` },
}
export default def

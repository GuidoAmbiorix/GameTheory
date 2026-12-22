import type { GameDef } from '../types'
import { dominoAdapter, dominoLessons } from './adapter'
import { DOMINO_LEVELS, dominoLevel } from './bot'
import DominoBoard from './DominoBoard.vue'
import DominoPlay from './DominoPlay.vue'

const def: GameDef = {
  id: 'domino',
  name: 'Dominó',
  tagline: 'Dominicano, por parejas',
  trains: 'Deducir qué tiene cada uno por lo que juega y por lo que pasa, y coordinarte con tu compañero sin hablar.',
  concepts: ['actualizacion-bayesiana', 'senal', 'juego-cooperativo'],
  school: { to: '/juegos/domino/escuela', title: 'Escuela de dominó: desde cero', text: 'Un método de cinco miradas, un mapa mental y 13 módulos con práctica sin fin.' },
  adapter: dominoAdapter,
  lessons: dominoLessons,
  Board: DominoBoard,
  Play: DominoPlay,
  levels: DOMINO_LEVELS,
  hint: (k) => { const l = dominoLevel(k); return `A ${l.goal} puntos. ${l.worlds ? `Los rivales recuerdan los pases e imaginan ${l.worlds} repartos por jugada${l.slip ? ', con algún descuido' : ''}.` : l.slip ? 'Los rivales juegan distraídos.' : 'Los rivales sueltan dobles y fichas pesadas, sin contar.'}` },
}
export default def

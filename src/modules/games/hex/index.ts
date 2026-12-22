import type { GameDef } from '../types'
import { hexAdapter, hexLessons } from './adapter'
import HexBoard from './HexBoard.vue'
import HexPlay from './HexPlay.vue'

const def: GameDef = {
  id: 'hex',
  name: 'Hex',
  tagline: 'El juego de John Nash',
  trains: 'Amenazas dobles, conexiones virtuales y el robo de estrategia: por qué el primero siempre puede ganar.',
  concepts: ['robo-de-estrategia', 'ventaja-del-primero-en-mover'],
  adapter: hexAdapter,
  lessons: hexLessons,
  Board: HexBoard,
  Play: HexPlay,
  levels: ['Novata', 'Táctica', 'Estratega', 'Maestra'],
}
export default def

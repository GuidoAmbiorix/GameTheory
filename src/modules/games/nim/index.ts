import type { GameDef } from '../types'
import { nimAdapter, nimLessons } from './adapter'
import NimBoard from './NimBoard.vue'
import NimPlay from './NimPlay.vue'

const def: GameDef = {
  id: 'nim',
  name: 'Nim',
  tagline: 'El juego resuelto',
  trains: 'Inducción hacia atrás y posiciones ganadoras: con la suma nim sabes siempre si ganas y cómo.',
  concepts: ['razonar-hacia-atras', 'estrategia-ganadora'],
  adapter: nimAdapter,
  lessons: nimLessons,
  Board: NimBoard,
  Play: NimPlay,
  levels: ['Despistada', 'Atenta', 'Calculadora', 'Perfecta'],
}
export default def

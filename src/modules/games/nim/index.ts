import type { GameDef } from '../types'
import { nimAdapter, nimLessons } from './adapter'
import { NIM_LEVELS, nimLevel } from './ai'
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
  levels: NIM_LEVELS,
  hint: (k) => { const l = nimLevel(k); return `${l.heaps} montones de hasta ${l.max} fichas. ${l.mistake ? `La máquina se despista ${Math.round(l.mistake * 100)} de cada 100 jugadas.` : 'La máquina no falla nunca: un solo error y pierdes.'}` },
}
export default def

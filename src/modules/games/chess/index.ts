import type { GameDef } from '../types'
import { chessAdapter, chessLessons } from './adapter'
import { CHESS_LEVELS, chessLevel } from './levels'
import ChessBoard from './ChessBoard.vue'
import ChessPlay from './ChessPlay.vue'

const def: GameDef = {
  id: 'chess',
  name: 'Ajedrez',
  tagline: 'Clásicos y Stockfish',
  trains: 'Recorrer un árbol de decisiones: anticipar la mejor respuesta del rival, podar lo que no sirve y pensar desde el final.',
  concepts: ['arbol-de-juego', 'minimax', 'razonar-hacia-atras'],
  adapter: chessAdapter,
  lessons: chessLessons,
  Board: ChessBoard,
  Play: ChessPlay,
  levels: CHESS_LEVELS,
  hint: (k) => { const l = chessLevel(k); return `Stockfish mira ${l.depth} ${l.depth === 1 ? 'jugada' : 'jugadas'} adelante, habilidad ${l.skill} de 20.${l.slip ? ` Mueve al azar ${Math.round(l.slip * 100)} de cada 100 veces.` : ''}` },
}
export default def

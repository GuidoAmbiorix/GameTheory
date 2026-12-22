import type { GameDef, GameId } from './types'

export interface GameEntry {
  id: GameId
  name: string
  tagline: string
  trains: string
  /** Nivel de la especialización con el que conecta. */
  level: number
  load?: () => Promise<GameDef>
}

const mod = (p: Promise<{ default: GameDef }>) => p.then((m) => m.default)

/** Juegos del apartado. Los que aún no tienen `load` aparecen como «próximamente». */
export const GAMES: GameEntry[] = [
  { id: 'nim', name: 'Nim', tagline: 'El juego resuelto', trains: 'Inducción hacia atrás y posiciones ganadoras.', level: 2, load: () => mod(import('./nim')) },
  { id: 'hex', name: 'Hex', tagline: 'El juego de John Nash', trains: 'Amenazas dobles y robo de estrategia.', level: 2, load: () => mod(import('./hex')) },
  { id: 'poker', name: 'Póker', tagline: 'Faroles con matemática', trains: 'Estrategias mixtas, valor esperado y equilibrio con información oculta.', level: 2, load: () => mod(import('./poker')) },
  { id: 'domino', name: 'Dominó', tagline: 'Dominicano, por parejas', trains: 'Inferencia por los pases, señales al compañero y cooperación.', level: 3, load: () => mod(import('./domino')) },
  { id: 'chess', name: 'Ajedrez', tagline: 'Clásicos y Stockfish', trains: 'Árboles de decisión, minimax y anticipar al rival.', level: 1, load: () => mod(import('./chess')) },
]

export const gameById = (id: string) => GAMES.find((g) => g.id === id)

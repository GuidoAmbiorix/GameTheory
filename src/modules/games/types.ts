import type { Component } from 'vue'
import type { GameId } from '@/db/database'

export type { GameId }

/**
 * Lo mínimo que un juego expone para que el reproductor de lecciones lo maneje sin conocer sus reglas.
 * S = estado de la mesa, M = jugada.
 */
export interface GameAdapter<S = unknown, M = unknown> {
  initial(setup: unknown): S
  apply(state: S, move: M): S
  /** ¿Son la misma jugada? Se usa para comparar tu respuesta en las pausas. */
  same(a: M, b: M): boolean
  /** Nombre corto de la jugada para el historial («Txd7», «toma 3 del montón B»…). */
  label(move: M, before: S): string
}

export interface LessonStep<M = unknown> {
  move: M
  /** Explicación de la jugada: qué concepto aplica y por qué. */
  text: string
  /** Slugs del glosario. */
  concepts?: string[]
  /** Pausa «¿qué jugarías tú?» antes de mostrar esta jugada. */
  ask?: boolean
  /** Otras jugadas que también se dan por buenas en la pausa. */
  accept?: M[]
  /** Pregunta de la pausa; por defecto «¿Qué jugarías?». */
  prompt?: string
}

export interface Lesson<M = unknown> {
  id: string
  title: string
  /** Concepto principal, en una línea. */
  concept: string
  summary: string
  setup?: unknown
  steps: LessonStep<M>[]
  /** Cierre: la idea que te llevas. */
  takeaway: string
}

/** Tablero: recibe el estado y, si `interactive`, emite `move` con la jugada elegida. */
export interface BoardProps<S = unknown> {
  state: S
  interactive?: boolean
}

export interface GameDef {
  id: GameId
  name: string
  tagline: string
  /** Qué entrena, en una frase. */
  trains: string
  concepts: string[]
  /** Curso desde cero, si el juego lo tiene. */
  school?: { to: string; title: string; text: string }
  adapter: GameAdapter<any, any>
  lessons: Lesson<any>[]
  Board: Component
  Play: Component
  /** Cuántos niveles tiene contra la máquina y qué cambia en cada uno. */
  levels: number
  hint: (level: number) => string
}

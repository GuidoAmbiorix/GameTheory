import type { Component } from 'vue'
import type { GameId, GymId } from '@/db/database'

export type SchoolId = GameId | GymId

/** Una idea del mapa mental: cabe en una frase y tiene un módulo donde se practica. */
export interface Idea {
  id: string
  title: string
  /** Regla corta para recordar en plena partida. */
  rule: string
  why: string
  /** Dato calculado o medido, si lo hay. */
  value?: string
  module: string
}
export interface Branch { letter: string; name: string; question: string; ideas: Idea[] }
export interface Rung { q: string; a: string }
/** `fig` es lo que dibuja la figura de esa escuela. */
export interface Step { text: string; fig?: unknown }
export interface Module { id: string; stage: string; title: string; goal: string; steps: Step[]; drills: string[] }

export interface Drill {
  kind: string
  q: string
  fig?: unknown
  /** Milisegundos que se ve la figura antes de taparse. */
  flash?: number
  options?: string[]
  answer?: number
  /** Explicación de una pregunta con opciones. */
  why?: string
  /** Pregunta que se responde sobre la figura. */
  judge?: (move: any) => { good: boolean; text: string }
}
export type Rnd = () => number

export interface School {
  id: SchoolId
  name: string
  /** Palabra del método; una letra por rama. */
  word: string
  lede: string
  branches: Branch[]
  /** Cómo pasar de mirar a decidir. */
  decide: { title: string; lede: string; rungs: Rung[] }
  modules: Module[]
  /** De dónde salen las afirmaciones y qué límite tienen. */
  note: string
  after: string
  /** Dibuja `fig`; si `interactive`, emite `move`. */
  Figure: Component
  make: (kind: string, rnd: Rnd) => Drill | null
}
/** Lo que el entrenador muestra en un turno: una lista por letra y el consejo final. */
export interface Coaching { looks: string[][]; verdict: { title: string; text: string } }

/** Ejercicios por ronda y aciertos para dominar el módulo. */
export const ROUND = 8
export const PASS = 6
export const refOf = (id: string) => `escuela-${id}`
export const moduleOf = (s: School, id: string) => s.modules.find((m) => m.id === id)
export const ideasOf = (s: Pick<School, 'branches'>) => s.branches.flatMap((b, branch) => b.ideas.map((i) => ({ ...i, branch })))

export function makeDrill(s: School, kind: string, rnd: Rnd = Math.random): Drill {
  for (let k = 0; k < 60; k++) {
    const d = s.make(kind, rnd)
    if (d) return d
  }
  throw new Error(`No se pudo crear el ejercicio ${s.id}/${kind}`)
}

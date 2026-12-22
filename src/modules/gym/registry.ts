import type { Component } from 'vue'
import type { GymId } from '@/db/database'

export type Pace = 'rápido' | 'lento' | 'medir'
export interface GymEntry {
  id: GymId
  name: string
  pace: Pace
  tagline: string
  trains: string
  minutes: number
  /** Nombres de los niveles; sin ellos el ejercicio tiene uno solo. */
  levels?: string[]
  concepts: string[]
  /** Cómo leer la medida guardada. */
  score: (n: number) => string
  /** Lo que sabemos y lo que no. */
  evidence: string
  load: () => Promise<{ default: Component }>
}

export const GYM: GymEntry[] = [
  {
    id: 'niebla', name: 'Chequeo de niebla', pace: 'medir', tagline: '1 o 3 minutos', minutes: 3, concepts: [],
    trains: 'Mide tu alerta y la compara con tu sueño y tu ejercicio, para encontrar qué te despeja a ti.',
    score: (n) => `${n} ms`, load: () => import('./games/FogCheck.vue'),
    evidence: 'La prueba de reacción de 3 minutos detecta falta de sueño. No diagnostica: compárate solo contigo, en el mismo aparato y con la misma duración.',
  },
  {
    id: 'relampago', name: 'Relámpago', pace: 'rápido', tagline: 'Matrices contra el reloj', minutes: 3, concepts: ['equilibrio-de-nash', 'estrategia-dominante'],
    trains: 'Ver de un vistazo la mejor respuesta, la estrategia dominante y el equilibrio.',
    levels: ['Mejor respuesta', 'Dominante', 'Lee al rival', 'Equilibrio'], score: (n) => `${(n / 1000).toFixed(1)} s`, load: () => import('./games/Lightning.vue'),
    evidence: 'La práctica te hará más rápido con matrices y problemas parecidos. No hay buena evidencia de que acelere todo tu pensamiento.',
  },
  {
    id: 'visual', name: 'Campo visual', pace: 'rápido', tagline: 'Dos cosas en un destello', minutes: 4, concepts: [],
    trains: 'Atender al centro y a la periferia a la vez, cada vez en menos tiempo.',
    levels: ['Limpio', 'Con ruido', 'Más ruido', 'Lleno'], score: (n) => `${n} ms`, load: () => import('./games/VisualField.vue'),
    evidence: 'Se inspira en el entrenamiento del estudio ACTIVE, hecho con mayores de 65 y sesiones de refuerzo. Este ejercicio no es aquel programa ni se ha probado por separado.',
  },
  {
    id: 'regla', name: 'Regla oculta', pace: 'lento', tagline: 'Busca el «no»', minutes: 4, concepts: ['actualizacion-bayesiana'],
    trains: 'Intentar refutar tu idea antes de creértela.',
    levels: ['12 pruebas', '9 pruebas', '7 pruebas', '5 pruebas'], score: (n) => `${n} ${n === 1 ? 'regla posible' : 'reglas posibles'}`, load: () => import('./games/HiddenRule.vue'),
    evidence: 'Entrenar contra el sesgo de confirmación con un juego y retroalimentación mejoró decisiones semanas después. Aquel juego era otro; este usa la tarea clásica 2-4-6.',
  },
  {
    id: 'calibracion', name: 'Calibración', pace: 'lento', tagline: '¿Qué tan seguro estás?', minutes: 4, concepts: ['creencia', 'valor-esperado'],
    trains: 'Que tu 80 % de seguridad acierte 8 de cada 10 veces.',
    score: (n) => `Brier ${n.toFixed(2).replace('.', ',')}`, load: () => import('./games/Calibration.vue'),
    evidence: 'Menos de una hora de entrenamiento probabilístico mejoró pronósticos reales entre 6 y 11 %.',
  },
  {
    id: 'dilema', name: 'Rival oculto', pace: 'lento', tagline: 'Dilema repetido', minutes: 4, concepts: ['cooperacion-condicional', 'reputacion', 'actualizacion-bayesiana'],
    trains: 'Descubrir la estrategia del otro mientras decides si cooperar.',
    levels: ['3 rivales', '5 rivales', '8 rivales', '8 con errores'], score: (n) => `${n} % del máximo`, load: () => import('./games/HiddenRival.vue'),
    evidence: 'Practica conceptos de los libros en un caso concreto. No se ha medido su efecto fuera del juego.',
  },
]
export const gymById = (id: string) => GYM.find((g) => g.id === id)

/** Sesión del día: medir, uno rápido y uno lento. Rota con la fecha. */
export function todaySession(now = new Date()): GymEntry[] {
  const day = Math.floor((now.getTime() - now.getTimezoneOffset() * 60000) / 86400000)
  const of = (p: Pace) => GYM.filter((g) => g.pace === p)
  const fast = of('rápido')
  const slow = of('lento')
  return [of('medir')[0], fast[day % fast.length], slow[day % slow.length]]
}

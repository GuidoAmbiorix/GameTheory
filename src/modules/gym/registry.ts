import type { Component } from 'vue'
import type { GymId } from '@/db/database'
import { calibrationGoal, dilemmaLevel, lightningLevel, ruleLevel, visualLevel } from './logic/levels'
import { AUCTION_LEVELS, ROUNDS, auctionLevel } from './logic/auction'
import { LIAR_LEVELS, liarLevel } from './logic/liar'
import { COLOR_LEVELS, colorLevel, ideaLevel } from './trains/engine'
import { PACKS } from './trains/ideas'

const KIND_NAMES = ['Mejor respuesta', 'Estrategia dominante', 'Leer al rival', 'Equilibrio de Nash']

export type Pace = 'rápido' | 'lento' | 'medir'
export interface GymEntry {
  id: GymId
  name: string
  pace: Pace
  tagline: string
  trains: string
  minutes: number
  /** Recorridos de niveles. Sin ellos es una medida, no un reto. */
  tracks: { name: string; levels: number }[]
  /** Qué cambia en un nivel y qué pide. */
  hint?: (level: number, track: number) => string
  /** El tablero necesita todo el ancho. */
  wide?: boolean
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
    tracks: [],
    score: (n) => `${n} ms`, load: () => import('./games/FogCheck.vue'),
    evidence: 'La prueba de reacción de 3 minutos detecta falta de sueño. No diagnostica: compárate solo contigo, en el mismo aparato y con la misma duración.',
  },
  {
    id: 'trenes', name: 'Guardagujas', pace: 'rápido', tagline: 'Trenes, vías e ideas', minutes: 3, concepts: ['razonar-hacia-atras', 'arbol-de-decision', 'costo-de-oportunidad'],
    trains: 'Repartir la atención entre varios trenes y reconocer a tiempo los conceptos de los libros.',
    wide: true,
    tracks: [{ name: 'Colores', levels: COLOR_LEVELS }, ...PACKS.map((p) => ({ name: p.title, levels: 4 })), { name: 'Todo mezclado', levels: 6 }],
    hint: (k, t) => { const c = t ? ideaLevel(k, t > PACKS.length) : colorLevel(k); return `${c.stations} estaciones · ${c.total} trenes${c.gold ? ' · los dorados cuentan doble' : ''}. Hasta 3 fallos para pasar; 1 para dos estrellas; ninguno para tres.` },
    score: (n) => `${n} %`, load: () => import('./games/Switchman.vue'),
    evidence: 'Practicar atención dividida mejora sobre todo este tipo de tarea. El modo Ideas sí repasa lo que lees: recuperar un concepto de memoria ayuda a retenerlo.',
  },
  {
    id: 'relampago', name: 'Relámpago', pace: 'rápido', tagline: 'Matrices contra el reloj', minutes: 3, concepts: ['equilibrio-de-nash', 'estrategia-dominante'],
    trains: 'Ver de un vistazo la mejor respuesta, la estrategia dominante y el equilibrio.',
    tracks: [{ name: 'Matrices', levels: 12 }],
    hint: (k) => { const c = lightningLevel(k); return `${KIND_NAMES[c.tier - 1]} en ${(c.limit / 1000).toFixed(1).replace('.', ',')} s. Pasas con 12 de 15; 14 dan dos estrellas y 15, tres.` },
    score: (n) => `${(n / 1000).toFixed(1)} s`, load: () => import('./games/Lightning.vue'),
    evidence: 'La práctica te hará más rápido con matrices y problemas parecidos. No hay buena evidencia de que acelere todo tu pensamiento.',
  },
  {
    id: 'visual', name: 'Campo visual', pace: 'rápido', tagline: 'Dos cosas en un destello', minutes: 4, concepts: [],
    trains: 'Atender al centro y a la periferia a la vez, cada vez en menos tiempo.',
    tracks: [{ name: 'Destellos', levels: 10 }],
    hint: (k) => { const c = visualLevel(k); return `Baja de ${c.goal} ms con ${c.noise} distractores. Cuanto más por debajo, más estrellas.` },
    score: (n) => `${n} ms`, load: () => import('./games/VisualField.vue'),
    evidence: 'Se inspira en el entrenamiento del estudio ACTIVE, hecho con mayores de 65 y sesiones de refuerzo. Este ejercicio no es aquel programa ni se ha probado por separado.',
  },
  {
    id: 'regla', name: 'Regla oculta', pace: 'lento', tagline: 'Busca el «no»', minutes: 4, concepts: ['actualizacion-bayesiana'],
    trains: 'Intentar refutar tu idea antes de creértela.',
    tracks: [{ name: 'Reglas', levels: 10 }],
    hint: (k) => { const c = ruleLevel(k); return `${c.tests} pruebas para separar ${c.pool} reglas posibles. Tres estrellas si dejas solo una en pie.` },
    score: (n) => `${n} ${n === 1 ? 'regla posible' : 'reglas posibles'}`, load: () => import('./games/HiddenRule.vue'),
    evidence: 'Entrenar contra el sesgo de confirmación con un juego y retroalimentación mejoró decisiones semanas después. Aquel juego era otro; este usa la tarea clásica 2-4-6.',
  },
  {
    id: 'calibracion', name: 'Calibración', pace: 'lento', tagline: '¿Qué tan seguro estás?', minutes: 4, concepts: ['creencia', 'valor-esperado'],
    trains: 'Que tu 80 % de seguridad acierte 8 de cada 10 veces.',
    tracks: [{ name: 'Afirmaciones', levels: 8 }],
    hint: (k) => `Brier por debajo de ${calibrationGoal(k).toFixed(2).replace('.', ',')}. Decir siempre 50 % da 0,25.`,
    score: (n) => `Brier ${n.toFixed(2).replace('.', ',')}`, load: () => import('./games/Calibration.vue'),
    evidence: 'Menos de una hora de entrenamiento probabilístico mejoró pronósticos reales entre 6 y 11 %.',
  },
  {
    id: 'dilema', name: 'Rival oculto', pace: 'lento', tagline: 'Dilema repetido', minutes: 4, concepts: ['cooperacion-condicional', 'reputacion', 'actualizacion-bayesiana'],
    trains: 'Descubrir la estrategia del otro mientras decides si cooperar.',
    tracks: [{ name: 'Rivales', levels: 10 }],
    hint: (k) => { const c = dilemmaLevel(k); return `${c.pool} estrategias posibles${c.noise ? `, que se equivocan el ${c.noise * 100} % de las veces` : ''}. Identifícala y logra el ${c.goal} % del máximo.` },
    score: (n) => `${n} % del máximo`, load: () => import('./games/HiddenRival.vue'),
    evidence: 'Practica conceptos de los libros en un caso concreto. No se ha medido su efecto fuera del juego.',
  },
  {
    id: 'subasta', name: 'Subasta a ciegas', pace: 'lento', tagline: 'La maldición del ganador', minutes: 5, concepts: ['maldicion-del-ganador', 'valor-esperado', 'informacion-incompleta'],
    trains: 'Preguntarte qué significa ganar antes de ofertar, y corregir tu optimismo a tiempo.',
    tracks: [{ name: 'Cofres', levels: AUCTION_LEVELS }],
    hint: (k) => { const c = auctionLevel(k); return `${ROUNDS} cofres, ${c.rivals} ${c.rivals === 1 ? 'rival' : 'rivales'} y un error de hasta ${c.error}. Termina con ganancia.` },
    score: (n) => `${n > 0 ? '+' : ''}${n} de ganancia`, load: () => import('./games/Auction.vue'),
    evidence: 'Practica un error bien documentado en subastas. No se ha medido si este ejercicio cambia decisiones fuera del juego.',
  },
  {
    id: 'mentiroso', name: 'Dados del mentiroso', pace: 'lento', tagline: 'Probabilidad y faroles', minutes: 5, concepts: ['probabilidad-condicional', 'actualizacion-bayesiana', 'senal'],
    trains: 'Estimar probabilidades de cabeza y leer lo que revela cada apuesta.',
    tracks: [{ name: 'Mesa', levels: LIAR_LEVELS }],
    hint: (k) => { const c = liarLevel(k); return `${c.dice} dados por jugador. ${c.read ? 'La máquina deduce tus dados por lo que apuestas' : 'La máquina solo mira sus dados'}${c.bluff >= 0.1 ? ' y farolea' : ''}.` },
    score: (n) => (n > 0 ? `+${n} rondas` : `${n} rondas`), load: () => import('./games/LiarDice.vue'),
    evidence: 'Practica probabilidad con información oculta. No se ha medido su efecto fuera del juego.',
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

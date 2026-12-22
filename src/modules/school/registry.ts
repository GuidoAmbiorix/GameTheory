import { ref, shallowRef, watch } from 'vue'
import type { School, SchoolId } from './types'

export interface SchoolEntry { id: SchoolId; name: string; word: string; line: string; gym?: boolean; load: () => Promise<{ default: School }> }

/** Todas las escuelas. `word` se repite aquí para listarlas sin cargar cada una; una prueba comprueba que coincide. */
export const SCHOOLS: SchoolEntry[] = [
  { id: 'chess', name: 'Ajedrez', word: 'JAQUE', line: 'De cómo se mueve un peón a calcular un mate en dos.', load: () => import('@/modules/games/chess/school') },
  { id: 'domino', name: 'Dominó', word: 'COMPA', line: 'De qué es una ficha a leer la mesa entera.', load: () => import('@/modules/games/domino/school') },
  { id: 'poker', name: 'Póker', word: 'FICHA', line: 'De qué gana a qué a farolear en la proporción justa.', load: () => import('@/modules/games/poker/school') },
  { id: 'nim', name: 'Nim', word: 'SUMA', line: 'La receta exacta para ganar, entendida y no memorizada.', load: () => import('@/modules/games/nim/school') },
  { id: 'hex', name: 'Hex', word: 'LAZOS', line: 'Caminos, puentes y jugadas que hacen dos cosas.', load: () => import('@/modules/games/hex/school') },
  { id: 'trenes', name: 'Guardagujas', word: 'VÍAS', line: 'Leer la red, ordenar por urgencia y soltar a tiempo.', gym: true, load: () => import('@/modules/gym/schools/trenes') },
  { id: 'relampago', name: 'Relámpago', word: 'NASH', line: 'Leer una matriz de pagos de un vistazo.', gym: true, load: () => import('@/modules/gym/schools/relampago') },
  { id: 'visual', name: 'Campo visual', word: 'MIRA', line: 'Centro y borde a la vez, sin mover los ojos.', gym: true, load: () => import('@/modules/gym/schools/visual') },
  { id: 'regla', name: 'Regla oculta', word: 'NIEGA', line: 'Diseñar la prueba que puede tumbar tu idea.', gym: true, load: () => import('@/modules/gym/schools/regla') },
  { id: 'calibracion', name: 'Calibración', word: 'BASE', line: 'Poner un número honesto a tu seguridad.', gym: true, load: () => import('@/modules/gym/schools/calibracion') },
  { id: 'dilema', name: 'Rival oculto', word: 'PACTO', line: 'Descubrir con quién juegas y cooperar sin que te usen.', gym: true, load: () => import('@/modules/gym/schools/dilema') },
  { id: 'subasta', name: 'Subasta a ciegas', word: 'VALE', line: 'Qué te dice ganar, y cuánto recortar por eso.', gym: true, load: () => import('@/modules/gym/schools/subasta') },
  { id: 'mentiroso', name: 'Dados del mentiroso', word: 'CUBO', line: 'Contar dados que no ves y leer cada apuesta.', gym: true, load: () => import('@/modules/gym/schools/mentiroso') },
  { id: 'niebla', name: 'Chequeo de niebla', word: 'NUBE', line: 'Medirte bien y sacar conclusiones que aguanten.', gym: true, load: () => import('@/modules/gym/schools/niebla') },
]
export const schoolEntry = (id: string) => SCHOOLS.find((s) => s.id === id)
export const playPath = (id: string) => (schoolEntry(id)?.gym ? `/juegos/gimnasio/${id}` : `/juegos/${id}`)

export function useSchool(id: () => string) {
  const school = shallowRef<School | null>(null)
  const missing = ref(false)
  watch(id, async (now) => {
    school.value = null
    const e = schoolEntry(now)
    missing.value = !e
    const s = (await e?.load())?.default ?? null
    if (id() === now) school.value = s
  }, { immediate: true })
  return { school, missing }
}

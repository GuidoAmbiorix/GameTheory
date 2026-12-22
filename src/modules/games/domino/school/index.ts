import type { School } from '@/modules/school/types'
import Figure from './Figure.vue'
import { make } from './drills'
import { BRANCHES, MEASURE } from './framework'
import { RUNGS } from './ladder'
import { MODULES } from './modules'

const school: School = {
  id: 'domino',
  name: 'Dominó',
  word: 'COMPA',
  lede: 'Desde qué es una ficha hasta leer la mesa. Un solo método, COMPA, y un mapa que se va encendiendo con lo que dominas.',
  branches: BRANCHES,
  decide: { title: 'Y para decidir, la escalera', lede: 'Baja y detente en el primer peldaño que se cumpla.', rungs: RUNGS.map(({ q, a }) => ({ q, a })) },
  modules: MODULES,
  note: MEASURE,
  after: 'En la partida puedes activar el entrenador: te muestra las cinco letras tapadas. Respóndelas tú y destápalas para comprobar. Cuando aciertes sin mirar, apágalo.',
  Figure,
  make,
}
export default school

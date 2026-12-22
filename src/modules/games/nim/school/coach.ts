import type { Coaching } from '@/modules/school/types'
import { list } from '@/modules/school/kit'
import { HEAP_NAMES, nimSum, winningMove, type NimState } from '../rules'

export const powers = (n: number) => [8, 4, 2, 1].filter((p) => n & p)
export const split = (n: number) => (n ? powers(n).join(' + ') : '0')

export function look(s: NimState): Coaching {
  const live = s.heaps.map((h, k) => ({ h, n: HEAP_NAMES[k] })).filter((x) => x.h)
  const x = nimSum(s.heaps)
  const m = winningMove(s)
  const cols = [8, 4, 2, 1].map((p) => ({ p, c: s.heaps.filter((h) => h & p).length })).filter((c) => c.c)
  return {
    looks: [
      live.map((h) => `${h.n}: ${h.h} = ${split(h.h)}.`),
      cols.map((c) => `Grupos de ${c.p}: ${c.c}. ${c.c % 2 ? 'Queda uno suelto.' : 'Se cancelan.'}`),
      [x ? `Sobra ${split(x)}: la suma nim es ${x}. Puedes ganar.` : 'No sobra nada: la suma nim es 0. Si el rival no falla, pierdes.'],
      m
        ? [`El grupo suelto más grande es ${powers(x)[0]}: toca un montón que lo tenga.`, `El montón ${HEAP_NAMES[m.heap]} debe quedar en ${s.heaps[m.heap] - m.take}.`]
        : ['Cualquier jugada deja algo suelto. Quita poco para que la partida dure y el rival pueda fallar.'],
    ],
    verdict: m
      ? { title: `Quita ${m.take} del montón ${HEAP_NAMES[m.heap]}`, text: `Pasa de ${s.heaps[m.heap]} a ${s.heaps[m.heap] - m.take} y todas las columnas quedan en pares.` }
      : { title: 'No hay jugada ganadora', text: `Alarga: quita una ficha y espera el error. Montones: ${list(live.map((h) => h.h))}.` },
  }
}

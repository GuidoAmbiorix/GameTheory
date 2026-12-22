import { ends, legal, pips, type DState, type Tile } from '../rules'
import type { Coaching } from '@/modules/school/types'
import { RUNGS, ladder, seenOf } from './ladder'
import { reasons } from './drills'

const WHO = ['Tú', 'Derecha', 'Compañero', 'Izquierda']
const name = (t: Tile) => t.join('·')

/** Las cinco miradas aplicadas a tu turno. Solo usa lo que tú puedes ver. */
export function look(s: DState): Coaching {
  const e = ends(s)
  const h = s.hands[0]
  const n = s.hands.map((x) => x.length)
  const left = (k: number) => 7 - seenOf(s, 0, k)
  const f = ladder(s)
  const reps = [0, 1, 2, 3, 4, 5, 6].map((k) => ({ k, c: h.filter((t) => t.includes(k)).length })).sort((a, b) => b.c - a.c)
  const tags = (k: number) => s.lacks[k].flatMap((v, i) => (v ? [i] : []))
  const min = Math.min(...n)
  const best = f[0]
  return { looks: [
    [
      ...(e ? [...new Set(e)].map((k) => `Del ${k}: ${left(k) === 0 ? 'ninguna escondida' : left(k) === 1 ? 'queda 1 escondida' : `quedan ${left(k)} escondidas`}.`) : ['Mesa vacía: sales tú.']),
      `Fuera de tu vista hay ${168 - pips(s.line) - pips(h)} puntos.`,
      `Fichas: tú ${n[0]}, derecha ${n[1]}, compañero ${n[2]}, izquierda ${n[3]}.`,
    ],
    [1, 2, 3].map((k) => `${WHO[k]}: ${tags(k).length ? `sin ${tags(k).join(', ')}` : 'nada seguro todavía'}.`),
    [
      `Puedes jugar: ${[...new Set(legal(s).map((m) => (m ? name(m.tile) : 'nada, pasas')))].join(', ')}.`,
      ...h.filter((t) => t[0] === t[1]).map((t) => `Doble ${t[0]}: ${left(t[0])} escondidas${left(t[0]) <= 2 ? ', en peligro' : ''}.`),
      reps[0].c >= 2 ? `Tu número fuerte: ${reps[0].k} (${reps[0].c} fichas).` : 'No repites ningún número.',
      `Tienes ${pips(h)} puntos.`,
    ],
    [
      n[2] < n[0] ? 'Tu compañero va por delante de ti: ábrele camino.' : 'No va por delante de ti.',
      n[2] === min ? 'Nadie tiene menos fichas que él.' : `Hay quien tiene menos fichas que él: ${n[2]} contra ${min}.`,
      tags(2).length ? `Dejar solo ${tags(2).join(' o ')} lo hace pasar: hazlo solo si tú tienes salida.` : 'No sabes de ningún número que le falte.',
    ],
    f.length ? f.map((x) => `${name(x.move!.tile)}${e && e[0] !== e[1] && x.move!.tile.includes(e[0]) && x.move!.tile.includes(e[1]) ? ` en el ${e[x.move!.side === 'L' ? 0 : 1]}` : ''}: ${reasons(s, x)}`) : ['Pasas: todos sabrán que te faltan esos números.'],
  ], verdict: !best ? { title: 'No tienes jugada', text: 'Pasas.' } : best.rung > 6 ? { title: 'Tu única opción tranca la mano', text: '' } : { title: `Peldaño ${best.rung}: ${RUNGS[best.rung - 1].q}`, text: `La escalera elige ${name(best.move!.tile)}. Es una guía rápida: la revisión al final de la mano calcula más.` } }
}

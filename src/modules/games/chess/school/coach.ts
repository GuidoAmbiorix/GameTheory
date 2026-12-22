import { Chess } from 'chess.js'
import type { Coaching } from '@/modules/school/types'
import { list } from '@/modules/school/kit'
import { spanish } from '../adapter'
import { THE, VALUE, flip, loose, mates, material, mobility, type Loose } from './logic'

const at = (x: Loose) => `${THE[x.type]} de ${x.sq}`

export function look(fen: string): Coaching {
  const c = new Chess(fen)
  const me = c.turn()
  const all = c.moves({ verbose: true })
  const checks = all.filter((m) => /[+#]/.test(m.san))
  const win = mates(c)
  const mine = loose(fen, me)
  const his = loose(fen, flip(me))
  // Qué haría el rival si yo pasara el turno.
  const pass = new Chess(fen)
  const free = !c.inCheck() && pass.setTurn(flip(me))
  const danger = free ? mates(pass) : []
  const m = material(fen)
  const diff = me === 'w' ? m.w - m.b : m.b - m.w
  const mob = mobility(fen)
  const names = (xs: { san: string }[]) => list(xs.slice(0, 5).map((x) => spanish(x.san)))
  const home = me === 'w' ? '1' : '8'
  const asleep = mob.filter((x) => 'nb'.includes(x.type) && x.sq[1] === home)
  const take = his[0]
  // Una captura solo se recomienda si no deja caer algo más valioso ni permite mate.
  const good = take && all.filter((x) => x.to === take.sq).sort((a, b) => VALUE[a.piece] - VALUE[b.piece]).find((x) => {
    const n = new Chess(x.after)
    return !mates(n).length && take.gain - (loose(x.after, me).filter((l) => l.sq !== take.sq)[0]?.gain ?? 0) > 0
  })
  return {
    looks: [
      [c.inCheck() ? `Estás en jaque: tienes ${all.length} ${all.length === 1 ? 'salida' : 'salidas'}.` : 'No estás en jaque.', checks.length ? `Puedes dar jaque con ${names(checks)}${checks.length > 5 ? '…' : ''}.` : 'No tienes jaques.', `Capturas posibles: ${all.filter((x) => x.captured).length}.`],
      [free ? (danger.length ? `Si no haces nada, te da mate con ${names(danger)}.` : 'Si pasaras el turno, no te daría mate.') : 'Primero resuelve el jaque.', ...(mine.length ? [`Quiere capturar ${at(mine[0])}.`] : [])],
      [mine.length ? `Tuyo en peligro: ${list(mine.slice(0, 3).map(at))}.` : 'Nada tuyo está colgado.', his.length ? `Suyo en peligro: ${list(his.slice(0, 3).map(at))}.` : 'Nada suyo está colgado.', `Material: ${diff === 0 ? 'igualado' : `${diff > 0 ? 'ventaja' : 'desventaja'} de ${Math.abs(diff)}`}.`],
      [asleep.length ? `Sin salir todavía: ${list(asleep.map((x) => `${THE[x.type]} de ${x.sq}`))}.` : 'Tus caballos y alfiles ya salieron.', ...(mob[0] ? [`La que menos se mueve: ${THE[mob[0].type]} de ${mob[0].sq}, con ${mob[0].n} jugadas.`] : [])],
      ['Imagina tu jugada hecha. ¿Qué jaque, captura o amenaza tiene él? Si no ves ninguna que duela, juega.'],
    ],
    verdict: win.length ? { title: `Mate con ${spanish(win[0].san)}`, text: 'Busca siempre primero el final de la partida.' }
      : danger.length ? { title: 'Evita el mate', text: `Amenaza ${names(danger)}. Dale salida al rey, tapa o captura.` }
      : good && take.gain >= (mine[0]?.gain ?? 0) ? { title: `Mira ${spanish(good.san)}`, text: `En esa casilla ganas ${take.gain}. Comprueba antes su mejor respuesta.` }
      : mine.length ? { title: `Salva ${at(mine[0])}`, text: 'Muévela, defiéndela o crea una amenaza mayor.' }
      : asleep.length ? { title: 'Desarrolla', text: `No hay nada urgente. Saca ${THE[asleep[0].type]} de ${asleep[0].sq} o enroca.` }
      : { title: 'Mejora tu peor pieza', text: mob[0] ? `${THE[mob[0].type][0].toUpperCase()}${THE[mob[0].type].slice(1)} de ${mob[0].sq} es buena candidata.` : 'Activa el rey y avanza tus peones libres.' },
  }
}

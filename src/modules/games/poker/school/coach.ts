import type { Coaching } from '@/modules/school/types'
import { pct } from '@/modules/school/kit'
import { equity, potOdds } from '../ai'
import { rankOf } from '../cards'
import { STREETS, debt, legal, made, pot, visible, type Hand } from '../engine'

/** Consejo por precio y fuerza. Es la misma cuenta que usa la revisión de la partida. */
export function advise(h: Hand, eq: number): Coaching['verdict'] {
  const up = legal(h).includes('raise')
  if (debt(h) > 0) {
    const need = potOdds(h)
    if (up && eq > 0.64 + 0.05 * h.raises) return { title: 'Sube', text: `Cerca de ${pct(eq)} de ganar: haz crecer el pozo mientras vas por delante.` }
    return eq >= need ? { title: 'Paga', text: `Tienes cerca de ${pct(eq)} y el precio pide ${pct(need)}.` } : { title: 'Retírate', text: `Cerca de ${pct(eq)} no alcanza el ${pct(need)} que pide el precio.` }
  }
  if (up && eq > 0.56) return { title: 'Apuesta por valor', text: `Cerca de ${pct(eq)}: te pagan más manos peores que mejores.` }
  if (up && eq < 0.42) return { title: 'Pasa, o farolea a veces', text: 'Con poca fuerza, apostar solo gana si el otro se retira. Hazlo en una fracción pequeña de las manos.' }
  return { title: 'Pasa', text: 'Fuerza media: apostar echa a las peores y solo te pagan las mejores.' }
}

export function look(h: Hand): Coaching {
  const me = h.turn
  const log = h.log.filter((l) => l.p !== me)
  const raises = h.aggr[1 - me]
  const past = `${raises ? `Apostó o subió ${raises} ${raises === 1 ? 'vez' : 'veces'}` : 'No ha apostado'} en esta mano.`
  const cost = debt(h) > 0 ? [`Pagar cuesta ${debt(h)} y el pozo tiene ${pot(h)}.`, `Necesitas ganar ${pct(potOdds(h))} de las veces.`] : ['Pasar es gratis.', `El pozo tiene ${pot(h)}.`]
  if (h.kind === 'kuhn') {
    const c = rankOf(h.hole[me][0]) - 9
    const owe = debt(h) > 0
    return {
      looks: [
        [[`J pierde contra todo.`, 'Q gana a J y pierde con K.', 'K gana siempre.'][c]],
        [me === 0 ? 'Hablas primero: decides sin saber nada.' : 'Hablas segundo: ya viste qué hizo.'],
        cost, [past, owe ? 'Quien apuesta suele tener K, o J si farolea. Con Q casi nunca conviene apostar.' : 'Si pasó, es algo menos probable que tenga K.'],
        [['Solo ganas si se retira.', 'Apostar con Q no sirve: J se va y K paga.', 'Apuesta para que te paguen.'][c]],
      ],
      verdict: owe ? [{ title: 'Retírate', text: 'J nunca gana al comparar.' }, { title: 'Paga cerca de 1 de cada 3 veces', text: 'Más contra quien farolea mucho, menos contra quien no farolea.' }, { title: 'Paga', text: 'Ganas siempre.' }][c]
        : [{ title: me === 0 ? 'Farolea como mucho 1 de cada 3 veces' : 'Farolea 1 de cada 3 veces', text: 'Lo justo para que no le convenga ni pagar siempre ni retirarse siempre.' }, { title: 'Pasa', text: 'Apostar con Q nunca mejora.' }, { title: 'Apuesta', text: me === 0 ? 'De primero también se puede pasar a veces para tender una trampa.' : 'De segundo, pasar solo pierde ocasiones de cobrar.' }][c],
    }
  }
  const eq = equity(h, me, 800)
  const late = me === 0
  return {
    looks: [
      [made(h, me) ? `Ahora tienes ${made(h, me)}.` : 'Aún no hay cartas comunes: cuentan el par, las altas y el mismo palo.', `Ganas cerca de ${pct(eq)} de las veces contra lo que sugieren sus apuestas.`],
      [visible(h).length ? (late ? 'Hablas último en esta ronda: ves su jugada antes.' : 'Hablas primero en esta ronda: decides con menos información.') : late ? 'Ahora hablas primero, pero desde el flop hablarás último.' : 'Ahora hablas último, pero desde el flop hablarás primero.', `Ronda: ${STREETS[h.street]}.`],
      cost,
      [past, log.length ? 'Más apuestas suyas, manos más fuertes en promedio.' : 'Aún no ha actuado: supón una mano cualquiera.'],
      ['¿Qué manos peores me pagan? ¿Qué manos mejores se retiran? Si ninguna, pasa.'],
    ],
    verdict: advise(h, eq),
  }
}

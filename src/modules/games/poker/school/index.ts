import type { Drill, Rnd, School } from '@/modules/school/types'
import { card, choice, int, mix, numbers, pct, pick, span, type Card as Theory } from '@/modules/school/kit'
import { equity, machineMove, potOdds, preflop, review } from '../ai'
import { DECK, HAND_NAMES, RANKS, face, handName, parse, rankOf, score, shuffled, suitOf, type Card } from '../cards'
import { KUHN, act, deal, debt, legal, pot, randomDeal, visible, type Action, type Hand } from '../engine'
import Figure from './Figure.vue'

const cards = (s: string) => s.split(' ').map(parse)
const nm = (c: Card) => { const f = face(c); return f.rank + f.suit }
const rows = (...r: [string, string][]) => ({ rows: r.map(([label, c]) => ({ label, cards: cards(c) })) })
/** Cartas del river que te hacen ganar viendo las dos manos. */
export const outsOf = (mine: Card[], his: Card[], board: Card[]) => DECK.filter((c) => ![...mine, ...his, ...board].includes(c) && score([...mine, ...board, c]) > score([...his, ...board, c]))
/** Probabilidad contra una mano al azar, por simulación. */
function versus(a: Card[], b: Card[], sims: number, rnd: Rnd) {
  const rest = DECK.filter((c) => !a.includes(c) && !b.includes(c))
  let w = 0
  for (let k = 0; k < sims; k++) {
    const board = shuffled(rest, rnd).slice(0, 5)
    const [x, y] = [score([...a, ...board]), score([...b, ...board])]
    w += x > y ? 1 : x === y ? 0.5 : 0
  }
  return w / sims
}
const label = ([a, b]: Card[]) => { const [h, l] = [a, b].sort((x, y) => rankOf(y) - rankOf(x)); return `${nm(h)} ${nm(l)}` }

const FLOW: Theory[] = [
  ['¿Cuántas cartas comunes se ven en el flop?', ['3', '4', '5'], 0, 'Flop: 3 a la vez. Luego el turn añade una y el river otra: 5 en total.'],
  ['Mano a mano, ¿quién habla primero después del flop?', ['La ciega grande', 'El botón', 'Quien apostó antes'], 0, 'El botón habla último desde el flop. Es su ventaja: decide viendo la jugada del otro.'],
  ['¿Con cuántas cartas se forma la mano final?', ['Las 5 mejores de 7', 'Las 7', 'Mis 2 y 3 comunes, siempre'], 0, 'Tienes 2 propias y 5 comunes. Cuentan las 5 mejores, usando dos, una o ninguna de las tuyas.'],
  ['¿Para qué sirven las ciegas?', ['Para que haya algo que ganar', 'Para castigar al que pierde', 'Para elegir quién reparte'], 0, 'Sin apuestas obligatorias, lo mejor sería esperar siempre la mano perfecta.'],
  ['El otro apuesta y tú pagas en el turn. ¿Qué pasa?', ['Sale el river', 'Se enseñan las cartas', 'Puedes volver a subir'], 0, 'Al igualar la apuesta se cierra la ronda y sale la siguiente carta. Se enseñan solo tras el river.'],
  ['Hablar último es una ventaja. ¿Por qué?', ['Decides con más información', 'Recibes mejores cartas', 'Pagas menos'], 0, 'Las cartas son las mismas. Lo que cambia es que ya viste si el otro apostó o pasó.'],
]
const LINES: Theory[] = [
  ['Un rival que casi nunca farolea sube en el river. Tienes una pareja. ¿Qué indica?', ['Que casi siempre me gana', 'Que farolea', 'Nada'], 0, 'Una señal vale por lo distinto que actúa con y sin mano. Si solo sube con fuerza, créele.'],
  ['Un rival apuesta el 90 % de las veces, tenga lo que tenga. Apuesta. ¿Cuánto cambia tu estimación?', ['Poco', 'Mucho a favor de que tiene mano', 'Mucho a favor de que no tiene'], 0, 'Si hace lo mismo con todo, su apuesta casi no informa.'],
  ['El rival pasó en el flop y en el turn, y apuesta fuerte en el river. ¿Qué haces primero?', ['Repasar qué manos jugaría así', 'Retirarme siempre', 'Pagar siempre'], 0, 'Se compara la historia completa: ¿qué manos habrían pasado dos veces y ahora apuestan? Puede ser una que mejoró o un farol.'],
  ['Una carta completa el color y el rival, que venía pagando, sube. ¿Qué gana peso?', ['El color', 'La pareja alta', 'Un farol, seguro'], 0, 'Pagar y luego subir justo cuando llega la carta encaja con un proyecto que se completó. No es certeza.'],
  ['Perdiste una mano pagando con 70 % de ganar cuando el precio pedía 25 %. ¿Jugaste mal?', ['No: la decisión era buena', 'Sí: perdí', 'Depende de cuánto perdí'], 0, 'Se juzga la decisión con lo que sabías entonces. El 30 % también ocurre.'],
]
const ACTIONS: Theory[] = [
  ['Tienes una mano muy fuerte y nadie ha apostado. ¿Para qué apuestas?', ['Para que paguen manos peores', 'Para que se retiren', 'Para asustar'], 0, 'Apuesta por valor: quieres que te paguen. Si todos se van, ganas menos.'],
  ['Mano media: las peores se irán y las mejores pagarán. ¿Qué haces?', ['Pasar', 'Apostar', 'Retirarte'], 0, 'Apostar aquí echa a quien ganabas y engorda el pozo cuando pierdes. Pasar es gratis.'],
  ['¿Cuál es el mejor momento para un farol?', ['Cuando el otro puede retirarse', 'Contra quien paga todo', 'Cuando estoy perdiendo fichas'], 0, 'El farol solo gana si se retiran. Contra quien paga siempre no funciona nunca.'],
  ['¿Qué es mejor para farolear: nada de nada, o un proyecto de color?', ['El proyecto', 'Nada de nada', 'Son iguales'], 0, 'Si te pagan, el proyecto todavía puede completarse. Tiene dos formas de ganar.'],
  ['El rival no se retira nunca. ¿Cómo cambia tu juego?', ['Menos faroles, más apuestas por valor', 'Más faroles', 'No cambia'], 0, 'Se explota su error: te pagará las manos buenas y nunca comprará tus faroles.'],
]

const kuhnAt = (rnd: Rnd): Hand => {
  const hero = int(rnd, 2) as 0 | 1
  let h = randomDeal('kuhn', hero, rnd)
  while (!h.over && h.turn !== hero) h = act(h, pick(rnd, legal(h)))
  return h
}

const MAKE: Record<string, (rnd: Rnd) => Drill | null> = {
  nombre: (rnd) => {
    // Se busca cada tipo por igual: al azar casi todo sería pareja o carta alta.
    const want = int(rnd, 8)
    for (let k = 0; k < 40000; k++) {
      const c = shuffled(DECK, rnd).slice(0, 5)
      if (Math.floor(score(c) / 13 ** 5) !== want) continue
      return { kind: 'nombre', q: '¿Qué mano es?', fig: { rows: [{ label: 'Cinco cartas', cards: c }] }, ...choice(rnd, HAND_NAMES[want], [want - 1, want + 1, want - 2, want + 2].filter((x) => x >= 0 && x < 9).map((x) => HAND_NAMES[x])), why: `Es ${HAND_NAMES[want]}. Orden de menor a mayor: ${HAND_NAMES.join(', ')}.` }
    }
    return null
  },
  orden: (rnd) => {
    const [a, b] = mix(rnd, HAND_NAMES.map((_, i) => i)).slice(0, 2)
    return { kind: 'orden', q: '¿Cuál gana?', options: [HAND_NAMES[a], HAND_NAMES[b]], answer: a > b ? 0 : 1, why: `De menor a mayor: ${HAND_NAMES.join(', ')}. Cuanto más difícil de formar, más vale.` }
  },
  gana: (rnd) => {
    const d = shuffled(DECK, rnd)
    const [a, b, board] = [d.slice(0, 2), d.slice(2, 4), d.slice(4, 9)]
    const [x, y] = [score([...a, ...board]), score([...b, ...board])]
    if (handName([...a, ...board]) === 'carta alta' && rnd() < 0.7) return null
    const [p, q] = [handName([...a, ...board]), handName([...b, ...board])]
    return { kind: 'gana', q: '¿Quién gana?', fig: { rows: [{ label: 'Rival', cards: b }, { label: 'Mesa', cards: board }, { label: 'Tú', cards: a }] }, options: ['Tú', 'Rival', 'Empate'], answer: x > y ? 0 : x < y ? 1 : 2, why: p !== q ? `Tú: ${p}. Rival: ${q}.` : x === y ? `Ambos forman las mismas cinco cartas: ${p}.` : `Los dos tienen ${p}. Decide la carta más alta de la combinación y, si es igual, las que acompañan.` }
  },
  mesa: (rnd) => card('mesa', rnd, FLOW),
  inicial: (rnd) => {
    for (let k = 0; k < 40; k++) {
      const d = shuffled(DECK, rnd)
      const [a, b] = [d.slice(0, 2), d.slice(2, 4)]
      if (Math.abs(preflop(a) - preflop(b)) < 0.08) continue
      const p = versus(a, b, 900, rnd)
      if (Math.abs(p - 0.5) < 0.09) continue
      const notes = (c: Card[]) => (rankOf(c[0]) === rankOf(c[1]) ? 'ya es pareja' : `${suitOf(c[0]) === suitOf(c[1]) ? 'mismo palo, ' : ''}alta ${face(Math.max(...c)).rank}`)
      return { kind: 'inicial', q: 'Antes del flop, ¿qué mano gana más veces si se ven las cinco cartas?', fig: { rows: [{ label: 'Mano 1', cards: a }, { label: 'Mano 2', cards: b }] }, options: ['Mano 1', 'Mano 2'], answer: p > 0.5 ? 0 : 1, why: `La favorita gana cerca de ${pct(Math.max(p, 1 - p))} (simulado). ${label(a)}: ${notes(a)}. ${label(b)}: ${notes(b)}. La otra sigue ganando a menudo: antes del flop hay pocas certezas.` }
    }
    return null
  },
  outs: (rnd) => {
    for (let k = 0; k < 300; k++) {
      const d = shuffled(DECK, rnd)
      const [a, b, board] = [d.slice(0, 2), d.slice(2, 4), d.slice(4, 8)]
      if (score([...a, ...board]) >= score([...b, ...board])) continue
      const o = outsOf(a, b, board)
      if (o.length < 2 || o.length > 15) continue
      const by: Record<string, string[]> = {}
      for (const c of o) (by[handName([...a, ...board, c])] ??= []).push(nm(c))
      return { kind: 'outs', q: 'Vas perdiendo y falta una carta. ¿Cuántas cartas te hacen ganar?', fig: { rows: [{ label: 'Rival', cards: b }, { label: 'Mesa', cards: board }, { label: 'Tú', cards: a }] }, ...numbers(rnd, o.length, pick(rnd, [1, 2, 3]), 0), why: `${Object.entries(by).map(([n, c]) => `${n}: ${c.join(' ')}`).join('. ')}. Total ${o.length} de 44, cerca de ${pct(o.length / 44)}.` }
    }
    return null
  },
  regla: (rnd) => {
    const o = pick(rnd, [4, 5, 6, 8, 9, 10, 12])
    const two = rnd() < 0.5
    const p = two ? 1 - ((47 - o) * (46 - o)) / (47 * 46) : o / 46
    const show = (x: number) => `${x} %`
    return { kind: 'regla', q: `Tienes ${o} cartas que te sirven y ${two ? 'faltan turn y river' : 'solo falta el river'}. ¿Qué probabilidad aproximada hay de que llegue alguna?`, ...numbers(rnd, Math.round(p * 100), pick(rnd, [8, 10]), 1, 90, show), why: `Regla rápida: cartas × ${two ? 4 : 2} = ${o * (two ? 4 : 2)} %. Exacto: ${pct(p)}.${two && o > 8 ? ' Con muchas cartas, la regla de 4 exagera un poco.' : ''}` }
  },
  precio: (rnd) => {
    const p = pick(rnd, [4, 6, 8, 10, 12, 20, 30])
    const b = pick(rnd, [p / 2, p, p / 4, p * 2].filter(Number.isInteger))
    const need = b / (p + 2 * b)
    return { kind: 'precio', q: `Hay ${p} en el pozo y el rival apuesta ${b}. ¿Qué porcentaje mínimo de veces debes ganar para que pagar no pierda fichas?`, ...choice(rnd, pct(need), [b / (p + b), b / p, need / 2, need + 0.12, need + 0.2].map((x) => pct(Math.min(0.95, x)))), why: `Pagas ${b} para llevarte un total de ${p + 2 * b}: ${b} ÷ ${p + 2 * b} = ${pct(need)}. Tu propio pago también cuenta en el total.` }
  },
  pagar: (rnd) => {
    const p = pick(rnd, [6, 8, 10, 12, 20])
    const b = pick(rnd, [p / 2, p, p / 4].filter(Number.isInteger))
    const o = pick(rnd, [2, 4, 5, 8, 9, 12, 15])
    const eq = o / 46
    const need = b / (p + 2 * b)
    if (Math.abs(eq - need) < 0.05) return null
    return { kind: 'pagar', q: `Falta el river. Solo ganas si llega una de ${o} cartas. Hay ${p} en el pozo y te apuestan ${b}. ¿Pagas?`, options: ['Pago', 'Me retiro'], answer: eq > need ? 0 : 1, why: `Llega ${pct(eq)} de las veces (${o} × 2). El precio pide ${b} ÷ ${p + 2 * b} = ${pct(need)}. ${eq > need ? 'Pagar gana a la larga.' : 'No compensa.'}` }
  },
  ev: (rnd) => {
    const p = pick(rnd, [10, 20, 30])
    const b = pick(rnd, [5, 10])
    const q = pick(rnd, [0.2, 0.3, 0.4, 0.5, 0.6])
    const v = Math.round((q * (p + b) - (1 - q) * b) * 10) / 10
    const show = (x: number) => `${x > 0 ? '+' : ''}${String(x).replace('.', ',').replace('-', '−')}`
    return { kind: 'ev', q: `Pozo de ${p}; te apuestan ${b}. Ganas ${pct(q)} de las veces y no habrá más apuestas. ¿Cuánto ganas de media al pagar?`, ...choice(rnd, show(v), [v + 3, v - 3, -v || 2, q * p, v + 6].map((x) => show(Math.round(x * 10) / 10))), why: `Ganas ${p + b} con ${pct(q)} y pierdes ${b} con ${pct(1 - q)}: ${show(Math.round(q * (p + b) * 10) / 10)} − ${String(Math.round((1 - q) * b * 10) / 10).replace('.', ',')} = ${show(v)}.` }
  },
  bayes: (rnd) => {
    const s = pick(rnd, [20, 25, 30, 40, 50])
    const hi = pick(rnd, [80, 90, 100])
    const lo = pick(rnd, [10, 20, 30, 50])
    const a = s * hi
    const b = (100 - s) * lo
    const p = a / (a + b)
    return { kind: 'bayes', q: `Crees que el rival tiene mano fuerte ${s} % de las veces. Con fuerte apuesta ${hi} %; con débil, ${lo} %. Acaba de apostar. ¿Probabilidad de que sea fuerte?`, ...choice(rnd, pct(p), [s / 100, hi / 100, p + 0.15, p - 0.15, 1 - p].filter((x) => x > 0.02 && x < 1 && Math.abs(x - p) > 0.05).map(pct)), why: `De 100 manos: ${s} fuertes, que apuestan ${dec1(a / 100)}; ${100 - s} débiles, que apuestan ${dec1(b / 100)}. Fuertes entre las que apuestan: ${dec1(a / 100)} ÷ ${dec1((a + b) / 100)} = ${pct(p)}.` }
  },
  historia: (rnd) => card('historia', rnd, LINES),
  accion: (rnd) => card('accion', rnd, ACTIONS),
  farol: (rnd) => {
    const p = pick(rnd, [4, 6, 8, 10, 12, 20])
    const b = pick(rnd, [p / 2, p, p * 2])
    const f = b / (p + b)
    return { kind: 'farol', q: `Pozo de ${p}. Faroleas ${b} sin ninguna opción de ganar si te pagan. ¿Con qué frecuencia debe retirarse el rival para no perder?`, ...choice(rnd, pct(f), [1 - f, b / (p + 2 * b), f + 0.12, f - 0.12].map(pct)), why: `Arriesgas ${b} para ganar ${p}: ${b} ÷ ${p + b} = ${pct(f)}. Si se retira más, el farol gana solo.` }
  },
  mezcla: (rnd) => {
    const p = pick(rnd, [4, 6, 10, 12])
    const b = pick(rnd, [p, p / 2])
    const v = b === p ? pick(rnd, [4, 6, 8, 10]) : pick(rnd, [6, 9, 12])
    const n = (v * b) / (p + b)
    return { kind: 'mezcla', q: `En el river apuestas ${b} en un pozo de ${p} con ${v} combinaciones de valor. ¿Cuántas de farol añades para que al rival le dé igual pagar?`, ...numbers(rnd, n, 1, 0), why: `El rival necesita ${b} ÷ ${p + 2 * b} = ${pct(b / (p + 2 * b))}. Con ${n} faroles y ${v} de valor, gana ${n} de ${n + v}: justo ese porcentaje.` }
  },
  kuhn: (rnd) => {
    const h = kuhnAt(rnd)
    if (h.over) return null
    const l = legal(h)
    // Solo decisiones con una respuesta dominante.
    const bad = l.filter((a) => review(h, a)?.good === false)
    if (bad.length !== 1) return null
    const good = l.find((a) => a !== bad[0])!
    return { kind: 'kuhn', q: 'Póker de tres cartas: J, Q y K. ¿Qué haces?', fig: { hand: h }, judge: ({ a }: { a: Action }) => ({ good: a === good, text: a === good ? { '0': 'J nunca gana al comparar.', '1': 'Con Q, apostar echa a J y solo paga K.', '2': 'K gana siempre: que el pozo crezca.' }[String(rankOf(h.hole[h.hero][0]) - 9)]! : review(h, a)!.text }) }
  },
  mano: (rnd) => {
    for (let k = 0; k < 60; k++) {
      const hero = int(rnd, 2) as 0 | 1
      let h = randomDeal('holdem', hero, rnd)
      const stop = span(rnd, 1, 3)
      while (!h.over && !(h.turn === hero && h.street >= stop && debt(h) > 0)) h = act(h, h.turn === hero ? (debt(h) ? 'call' : 'check') : machineMove(h, 4, rnd))
      if (h.over) continue
      const eq = equity(h, hero, 1500, 1, rnd)
      const need = potOdds(h)
      if (Math.abs(eq - need) < 0.12) continue
      return { kind: 'mano', q: `Te apuestan ${debt(h)} con ${pot(h)} en el pozo. ¿Sigues o te retiras?`, fig: { hand: h }, judge: ({ a }: { a: Action }) => ({ good: (a !== 'fold') === eq > need, text: `Con ${visible(h).length} cartas en la mesa tienes ${handName([...h.hole[hero], ...visible(h)])} y ganas cerca de ${pct(eq)} contra manos que apostarían así. El precio pide ${pct(need)}.` }) }
    }
    return null
  },
}
function dec1(x: number) { return String(Math.round(x * 10) / 10).replace('.', ',') }

const kuhnHand = (mine: number, his: number, hero: 0 | 1, acts: Action[] = []) => acts.reduce((h, a) => act(h, a), deal('kuhn', hero === 0 ? [[KUHN[mine]], [KUHN[his]]] : [[KUHN[his]], [KUHN[mine]]], [], hero))

const school: School = {
  id: 'poker', name: 'Póker', word: 'FICHA',
  lede: `Desde qué mano gana hasta por qué hay que farolear con frecuencia exacta. ${RANKS.length * 4} cartas, dos ocultas y una pregunta en cada turno: ¿vale lo que cuesta?`,
  branches: [
    { letter: 'F', name: 'Fuerza', question: '¿Qué tengo hoy y en qué puede convertirse?', ideas: [
      { id: 'orden', title: 'El orden de las manos', rule: 'Más rara, más vale.', why: 'Pareja, doble pareja, trío, escalera, color, full, póker y escalera de color. Tiene que salir sin pensar.', module: 'manos' },
      { id: 'inicio', title: 'Las dos primeras', rule: 'Pareja, altas, mismo palo, seguidas. En ese orden.', why: 'La pareja ya está hecha. Las altas ganan los empates. El palo y la continuidad suman menos de lo que parece.', module: 'inicio' },
      { id: 'outs', title: 'Cartas que te salvan', rule: 'Cuenta las que te hacen ganar, no las que mejoran.', why: 'Mejorar a una pareja no sirve si el otro ya tiene doble pareja.', module: 'outs' },
      { id: 'regla', title: 'Regla del 2 y del 4', rule: 'Una carta por venir: × 2. Dos: × 4.', why: 'Convierte cartas útiles en porcentaje sin calculadora. Con más de ocho cartas, el 4 exagera un poco.', value: '9 cartas: 20 % con una, 35 % con dos', module: 'outs' },
    ] },
    { letter: 'I', name: 'Información', question: '¿Quién decide sabiendo más?', ideas: [
      { id: 'posicion', title: 'Hablar último', rule: 'El botón ve antes de decidir.', why: 'Mismas cartas, mejor información. Desde el flop puedes jugar más manos cuando hablas después.', module: 'mesa' },
      { id: 'rondas', title: 'Cuatro rondas', rule: '0, 3, 4 y 5 cartas comunes.', why: 'Cada ronda revela cartas y también intenciones. Una decisión temprana arrastra a las siguientes.', module: 'mesa' },
      { id: 'oculta', title: 'Tú también informas', rule: 'Si solo apuesto fuerte, me leen.', why: 'Cada costumbre es información regalada. Variar a propósito es parte del juego.', module: 'kuhn' },
    ] },
    { letter: 'C', name: 'Costo', question: '¿Qué precio me ofrecen?', ideas: [
      { id: 'precio', title: 'Precio del pozo', rule: 'Lo que pago ÷ el pozo final.', why: 'Es el porcentaje mínimo de veces que debes ganar. No depende de tus cartas.', value: 'Apuesta del tamaño del pozo: 33 %; de medio pozo: 25 %', module: 'precio' },
      { id: 'compara', title: 'Precio contra fuerza', rule: 'Más probabilidad que precio: pago.', why: 'Es toda la decisión cuando no quedan más apuestas. Antes del river, el dinero futuro la matiza.', module: 'precio' },
      { id: 'ev', title: 'Valor esperado', rule: 'Gano × veces − pierdo × veces.', why: 'Junta premio y riesgo en un solo número. Las decisiones se comparan por ese número y no por la mano que salió.', module: 'valor' },
    ] },
    { letter: 'H', name: 'Historia', question: '¿Qué cuentan sus apuestas?', ideas: [
      { id: 'bayes', title: 'Cada apuesta mueve la balanza', rule: '¿Cuánto más la haría con mano fuerte?', why: 'La señal informa por la diferencia entre lo que hace con fuerza y sin ella.', module: 'historia' },
      { id: 'tipo', title: 'Primero, qué rival es', rule: 'Miedoso: créele. Farolero: págale.', why: 'La misma apuesta significa cosas distintas según con qué frecuencia farolea.', module: 'historia' },
      { id: 'decision', title: 'Decisión y resultado', rule: 'Perder no prueba que jugué mal.', why: 'En pocas manos manda la suerte. Revisa con lo que sabías entonces.', module: 'valor' },
    ] },
    { letter: 'A', name: 'Acción', question: '¿Para qué apuesto?', ideas: [
      { id: 'valor', title: 'Apostar por valor', rule: '¿Qué mano peor me paga?', why: 'Si ninguna peor paga, tu apuesta solo la aceptan las que te ganan.', module: 'apostar' },
      { id: 'medio', title: 'La mano media pasa', rule: 'Ni valor ni farol: pasa.', why: 'Apostar con fuerza media echa a las peores y engorda el pozo contra las mejores.', module: 'apostar' },
      { id: 'farol', title: 'El farol tiene precio', rule: 'Apuesta ÷ (pozo + apuesta) = retiradas que necesito.', why: 'Un farol del tamaño del pozo debe funcionar la mitad de las veces.', module: 'farol' },
      { id: 'mezcla', title: 'La mezcla justa', rule: 'Pozo entero: un farol por cada dos de valor.', why: 'Con esa proporción, al rival le da igual pagar o retirarse. No puede aprovecharse de ti.', module: 'farol' },
    ] },
  ],
  decide: { title: 'Y para decidir', lede: 'Dos caminos según si te apostaron o no.', rungs: [
    { q: '¿Me apostaron?', a: 'Si no, salta al paso 4.' },
    { q: '¿Mi probabilidad supera el precio?', a: 'Si no, me retiro.' },
    { q: '¿La supera con mucho?', a: 'Subo. Si es justo, pago.' },
    { q: '¿Me paga alguna mano peor?', a: 'Apuesto por valor.' },
    { q: '¿Se retira alguna mejor?', a: 'Puedo farolear, en la proporción justa.' },
    { q: '¿Ninguna de las dos?', a: 'Paso.' },
  ] },
  modules: [
    { id: 'manos', stage: 'Desde cero', title: 'Qué mano gana', goal: 'Reconocer y ordenar las nueve manos.', drills: ['nombre', 'orden', 'gana'], steps: [
      { text: 'La baraja tiene 52 cartas: 13 valores y 4 palos. El orden es 2, 3… 10, J, Q, K, A. Ningún palo vale más que otro.' },
      { text: 'Pareja: dos del mismo valor. Doble pareja: dos parejas. Trío: tres iguales.', fig: rows(['Pareja', '9s 9h Kd 7c 2s'], ['Doble pareja', 'Js Jd 4h 4c As'], ['Trío', '6s 6h 6d Qc 3s']) },
      { text: 'Escalera: cinco valores seguidos. Color: cinco del mismo palo. El as puede ir arriba, o abajo en A-2-3-4-5.', fig: rows(['Escalera', '5s 6d 7h 8c 9s'], ['Color', 'Ah Jh 8h 5h 2h']) },
      { text: 'Full: trío y pareja. Póker: cuatro iguales. Escalera de color: las dos cosas a la vez.', fig: rows(['Full', 'Ts Th Td 3c 3s'], ['Póker', 'Qs Qh Qd Qc 5s'], ['Esc. de color', '6c 7c 8c 9c Tc']) },
      { text: 'Si los dos tienen el mismo tipo, gana la combinación más alta. Si también empata, deciden las cartas que acompañan. El palo nunca desempata.', fig: rows(['Gana', 'Ks Kh Ad 7c 2s'], ['Pierde', 'Kd Kc Qh 9s 8d']) },
    ] },
    { id: 'mesa', stage: 'Desde cero', title: 'Cómo va una mano', goal: 'Seguir las rondas y saber quién habla.', drills: ['mesa', 'gana'], steps: [
      { text: 'Dos jugadores. Cada uno recibe dos cartas que solo él ve. Antes se ponen las ciegas: 1 el botón y 2 el otro.' },
      { text: 'Hay cuatro rondas de apuestas: antes del flop, flop con tres cartas comunes, turn con una más y river con la última.', fig: rows(['Flop', 'Kh 8s 3d'], ['Turn', '8c'], ['River', '2h']) },
      { text: 'En tu turno pasas o apuestas si nadie ha apostado. Si te apostaron, te retiras, pagas o subes.' },
      { text: 'Aquí las apuestas son fijas: 2 en las dos primeras rondas y 4 en las dos últimas. En otras mesas se apuesta cualquier cantidad.' },
      { text: 'Antes del flop habla primero el botón. Desde el flop habla último, y esa es su ventaja.' },
    ] },
    { id: 'inicio', stage: 'Fuerza', title: 'Las dos primeras cartas', goal: 'Comparar manos iniciales.', drills: ['inicial'], steps: [
      { text: 'Una pareja ya hecha es favorita contra dos cartas más altas, pero por poco. Es casi una moneda al aire.', fig: rows(['Pareja', '8s 8h'], ['Dos altas', 'Ad Kc']) },
      { text: 'Si compartes la carta alta, la otra decide. A-K domina a A-7: el rival solo suele ganar si llega un 7.', fig: rows(['Domina', 'As Kh'], ['Dominada', 'Ad 7c']) },
      { text: 'Mismo palo y seguidas ayudan, pero menos de lo que se cree. No convierten una mano mala en buena.', fig: rows(['Bonita', '6h 5h'], ['Mejor', 'Ks Td']) },
      { text: 'Mano a mano se juegan muchas más manos que en una mesa llena. Con un solo rival, a menudo nadie tiene nada.' },
    ] },
    { id: 'outs', stage: 'Fuerza', title: 'Cartas que te salvan', goal: 'Contarlas y pasarlas a porcentaje.', drills: ['outs', 'regla'], steps: [
      { text: 'Tienes cuatro corazones y falta una carta. De los trece corazones ves cuatro: quedan nueve que completan el color.', fig: rows(['Mesa', 'Kh 8h 3s 2d'], ['Tú', 'Ah 6h']) },
      { text: 'Escalera abierta por los dos lados: ocho cartas. Aquí sirven los cuatro 4 y los cuatro 9.', fig: rows(['Mesa', '6s 7d Kc 2h'], ['Tú', '5h 8s']) },
      { text: 'Escalera con un hueco en medio: cuatro cartas. Aquí solo sirven los 7.', fig: rows(['Mesa', '6s 9d Kc 2h'], ['Tú', '5h 8s']) },
      { text: 'Regla rápida: si falta una carta, multiplica por 2. Si faltan dos, por 4. Nueve cartas dan cerca de 20 % y 35 %.' },
      { text: 'Descuenta las trampas: una carta que te da pareja puede darle color al otro. Esa no es tuya.' },
    ] },
    { id: 'precio', stage: 'Costo', title: 'El precio del pozo', goal: 'Decidir si pagar con una división.', drills: ['precio', 'pagar'], steps: [
      { text: 'Hay 10 en el pozo y te apuestan 5. Pagas 5 para llevarte 20 en total: lo que había, su apuesta y la tuya.' },
      { text: '5 ÷ 20 = 25 %. Si ganas más de una de cada cuatro veces, pagar da beneficio.' },
      { text: 'Memoriza tres: apuesta de medio pozo, 25 %. De pozo entero, 33 %. Del doble del pozo, 40 %.' },
      { text: 'Compara con tus cartas útiles. Nueve cartas y falta una: cerca de 20 %. Contra medio pozo no alcanza; contra un cuarto de pozo, que pide 17 %, sí.' },
      { text: 'Si quedan rondas, el cálculo cambia: puedes cobrar más cuando aciertes, o tener que pagar otra vez.' },
    ] },
    { id: 'valor', stage: 'Costo', title: 'Valor esperado', goal: 'Poner en un número una decisión.', drills: ['ev', 'historia'], steps: [
      { text: 'Valor esperado: lo que ganas por las veces que ganas, menos lo que pierdes por las veces que pierdes.' },
      { text: 'Pozo de 20, te apuestan 10 y ganas 40 %. Ganas 30 cuatro de cada diez veces: +12. Pierdes 10 seis de cada diez: −6. Total: +6.' },
      { text: 'Retirarte vale 0. Lo que pusiste antes ya no es tuyo y no debe influir.' },
      { text: 'El número describe el promedio de muchas manos. En una sola puede pasar cualquier cosa: por eso se revisan decisiones y no resultados.' },
    ] },
    { id: 'historia', stage: 'Historia', title: 'Leer las apuestas', goal: 'Actualizar lo que crees con cada acción.', drills: ['bayes', 'historia'], steps: [
      { text: 'Antes de que apueste, estima: ¿cuántas de cada 100 manos suyas son fuertes? Digamos 30.' },
      { text: 'Con fuerte apuesta 9 de cada 10: son 27. Con débil, 2 de cada 10: 70 × 0,2 = 14.' },
      { text: 'Apostó. De 41 manos que apuestan, 27 son fuertes: 66 %. Tu 30 % pasó a 66 %.' },
      { text: 'Si apostara igual con todo, tu número no se movería. Lo que informa es la diferencia.' },
      { text: 'Por eso importa conocer al rival. Contra quien no farolea, una subida casi cierra la duda.' },
    ] },
    { id: 'apostar', stage: 'Acción', title: 'Por qué apostar', goal: 'Tener un motivo antes de poner fichas.', drills: ['accion'], steps: [
      { text: 'Solo hay dos motivos buenos: que paguen manos peores, o que se retiren mejores.' },
      { text: 'Mano fuerte: valor. Pregunta qué te paga y cuánto aguantaría.' },
      { text: 'Mano sin futuro: farol, si el rival puede soltar algo mejor. Preferible con cartas que aún puedan completarse.' },
      { text: 'Mano media: ninguno de los dos motivos. Pasa e intenta llegar barato al final.' },
      { text: 'Contra alguien concreto, cambia: a quien paga todo, solo valor. A quien se asusta, más faroles.' },
    ] },
    { id: 'farol', stage: 'Acción', title: 'La matemática del farol', goal: 'Saber cuánto debe funcionar y con qué frecuencia hacerlo.', drills: ['farol', 'mezcla'], steps: [
      { text: 'Faroleas 10 en un pozo de 10. Si se retira la mitad de las veces, quedas en paz. Más de la mitad, ganas con cualquier carta.' },
      { text: 'La fórmula: apuesta ÷ (pozo + apuesta). Medio pozo necesita 33 %; el doble del pozo, 67 %.' },
      { text: 'Ahora desde el otro lado: si nunca faroleas, el rival se retira y tus manos buenas no cobran. Si faroleas siempre, te paga.' },
      { text: 'Hay una proporción en la que le da igual. Con apuesta del tamaño del pozo necesita ganar 33 %: un farol por cada dos manos de valor.' },
      { text: 'Es una estrategia mixta: se decide al azar con proporciones fijas. No busca engañar esta vez, sino que nadie pueda explotarte nunca.' },
    ] },
    { id: 'kuhn', stage: 'Información', title: 'Póker de tres cartas', goal: 'Ver la teoría completa en miniatura.', drills: ['kuhn', 'farol'], steps: [
      { text: 'Solo J, Q y K. Cada uno pone 1 y recibe una. Se puede apostar 1, una sola vez. Es tan pequeño que se resuelve entero.', fig: { hand: kuhnHand(2, 0, 0) } },
      { text: 'Con K y una apuesta en contra, paga siempre. Con J, retírate siempre. Ahí no hay duda.', fig: { hand: kuhnHand(2, 1, 1, ['raise']) } },
      { text: 'Con Q no apuestes: J se retira y K paga. Solo te aceptan cuando pierdes.', fig: { hand: kuhnHand(1, 0, 1, ['check']) } },
      { text: 'Con J y tras un pase, farolear cerca de una de cada tres veces es lo justo. Menos, y tus K no cobran; más, y te pagan con Q.', fig: { hand: kuhnHand(0, 1, 1, ['check']) } },
      { text: 'Aun jugando perfecto, quien habla primero pierde 1/18 de ficha por mano. Ese es el precio exacto de decidir con menos información.' },
    ] },
    { id: 'todo', stage: 'Todo junto', title: 'FICHA completo', goal: 'Decidir en manos reales.', drills: ['mano', 'outs', 'mano', 'pagar', 'mano', 'bayes', 'mano', 'mezcla'], steps: [
      { text: 'Fuerza, Información, Costo, Historia, Acción. En la mesa: qué tengo, quién habla, cuánto cuesta, qué cuenta su apuesta y para qué pongo fichas.' },
      { text: 'Las manos que siguen salen de partidas simuladas. Tu probabilidad se calcula dando más peso a manos fuertes cuanto más apostó el rival.' },
      { text: 'Es un modelo del rival, no una certeza. Contra una persona concreta, ajusta ese peso con lo que hayas visto.' },
      { text: 'Aquí se juega con fichas de mentira y para aprender a decidir. Con dinero, la comisión de la casa y la suerte cambian la cuenta.' },
    ] },
  ],
  note: 'Los precios, las cartas útiles y las proporciones de farol son cálculo exacto. La probabilidad de ganar una mano en curso sale de una simulación que supone cómo apuesta el rival.',
  after: 'El entrenador muestra las cinco letras en cada decisión tuya. Primero estima el porcentaje y el precio de cabeza; después destapa.',
  Figure,
  make: (kind, rnd) => MAKE[kind](rnd),
}
export default school

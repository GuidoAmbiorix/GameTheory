import type { Drill, Rnd, School } from '@/modules/school/types'
import { card, choice, numbers, pick, span, type Card } from '@/modules/school/kit'
import TableFig from './figs/TableFig.vue'

const IDEAS: Card[] = [
  ['Todas las estimaciones son imparciales. ¿Por qué quien gana suele pagar de más?', ['Porque gana quien más exageró', 'Porque los rivales mienten', 'Por mala suerte'], 0, 'Cada una acierta en promedio, pero la más alta fue elegida por ser alta. Esa selección es la maldición del ganador.'],
  ['Entran más competidores, con el mismo error. ¿Qué haces con tu oferta?', ['Bajarla', 'Subirla para no perder', 'Dejarla igual'], 0, 'En objetos con el mismo valor para todos, ser el más alto entre muchos exige un error más optimista.'],
  ['Se subasta un cuadro que solo quieres para tu casa y no revenderás. ¿Se aplica igual la maldición?', ['Mucho menos: el valor es personal', 'Igual', 'Más'], 0, 'La maldición aparece cuando el valor es común y desconocido. Si el valor es tuyo, que otros ofrezcan menos no te corrige.'],
  ['Ganaste y el segundo ofreció muchísimo menos. ¿Qué te dice?', ['Que quizá sobrestimaste', 'Que fuiste más listo', 'Nada'], 0, 'Los demás también vieron el objeto. Una distancia grande es una señal en tu contra.'],
  ['Llevas seis rondas sin ganar. ¿Qué haces?', ['Mantengo mi regla', 'Subo para compensar', 'Ofrezco mi estimación entera'], 0, 'No ganar vale 0; ganar pagando de más vale menos que 0. Las rondas pasadas no cambian la siguiente.'],
  ['Una empresa compra a otra tras superar a cinco compradores. ¿Qué conviene preguntarse?', ['¿Qué vieron los cinco que se retiraron?', '¿Cómo celebrarlo?', '¿Cuánto más habría pagado?'], 0, 'Cinco equipos con datos parecidos pusieron un número menor. Eso es información sobre el valor.'],
  ['Mejoras tu estimación y tu margen de error baja a la mitad. ¿Qué puedes hacer?', ['Recortar menos', 'Recortar más', 'Dejar de recortar'], 0, 'El recorte protege del error. Con menos error necesitas menos protección, y ganas más veces.'],
]
const MAKE: Record<string, (rnd: Rnd) => Drill | null> = {
  rango: (rnd) => {
    const s = span(rnd, 45, 95)
    const e = pick(rnd, [8, 12, 16, 20])
    return { kind: 'rango', q: `Estimas ${s} y el error llega a ${e} hacia cualquier lado. ¿Entre qué valores puede estar el real?`, ...choice(rnd, `${s - e} y ${s + e}`, [`${s} y ${s + e}`, `${s - e} y ${s}`, `${s - e / 2} y ${s + e / 2}`, `${s - 2 * e} y ${s + 2 * e}`]), why: `${s} − ${e} = ${s - e} y ${s} + ${e} = ${s + e}.` }
  },
  saldo: (rnd) => {
    const v = span(rnd, 45, 90)
    const e = pick(rnd, [8, 12, 16])
    const bids = Array.from({ length: 4 }, () => v + span(rnd, -e, e) - pick(rnd, [0, e / 2, e]))
    if (new Set(bids).size < 4) return null
    const top = Math.max(...bids)
    const show = (n: number) => (n > 0 ? `gana ${n}` : n < 0 ? `pierde ${-n}` : 'ni gana ni pierde')
    return { kind: 'saldo', q: `El objeto valía ${v}. ¿Cómo le va a quien gana la subasta?`, fig: { head: ['Persona', 'Oferta'], rows: bids.map((b, k) => ['ABCD'[k], String(b)]) }, ...choice(rnd, show(v - top), [v - top + 5, top - v || 4, v - Math.min(...bids), v - top - 6].map(show)), why: `Gana ${'ABCD'[bids.indexOf(top)]} con ${top}. ${v} − ${top} = ${String(v - top).replace('-', '−')}. Los demás quedan en 0.` }
  },
  exceso: (rnd) => {
    const n = pick(rnd, [2, 3, 4, 5, 7])
    const e = pick(rnd, [12, 15, 20, 24, 30].filter((x) => Number.isInteger((x * (n - 1)) / (n + 1))))
    if (!e) return null
    const x = (e * (n - 1)) / (n + 1)
    return { kind: 'exceso', q: `${n} personas estiman con error de hasta ${e}, repartido por igual. En promedio, ¿cuánto se pasa la estimación más alta?`, ...numbers(rnd, x, pick(rnd, [2, 3, 4]), 0), why: `Error × (n − 1) ÷ (n + 1) = ${e} × ${n - 1} ÷ ${n + 1} = ${x}. Con más personas se acerca al error completo.` }
  },
  guia: (rnd) => {
    const s = span(rnd, 50, 95)
    const e = pick(rnd, [8, 12, 16, 20])
    return { kind: 'guia', q: `Estimas ${s}, el error llega a ${e} y hay varios rivales. ¿Qué oferta sigue la guía de esta escuela?`, ...choice(rnd, String(s - e), [s, s - e / 2, s - 2 * e, s + e].map(String)), why: `Estimación menos el margen entero: ${s} − ${e} = ${s - e}. El valor real no puede estar por debajo, así que si ganas no pierdes.` }
  },
  peor: (rnd) => {
    const s = span(rnd, 50, 90)
    const e = pick(rnd, [8, 12, 16, 20])
    const cut = pick(rnd, [0, e / 4, e / 2, e])
    const b = s - cut
    return { kind: 'peor', q: `Estimas ${s} con error de hasta ${e} y ofreces ${b}. Si ganas, ¿cuánto puedes perder en el peor caso?`, ...numbers(rnd, e - cut, 4, 0), why: `El valor mínimo posible es ${s - e}. Pagando ${b}: ${b} − ${s - e} = ${e - cut}.${cut === e ? ' Recortaste todo el margen: no puedes perder.' : ''}` }
  },
  compara: (rnd) => {
    const e = pick(rnd, [12, 20])
    const [a, b] = [pick(rnd, [2, 3]), pick(rnd, [5, 6, 7])]
    const flip = rnd() < 0.5
    const s = span(rnd, 60, 90)
    return { kind: 'compara', q: `Tu estimación es ${s} y el error llega a ${e} en las dos subastas. En una sois ${flip ? b : a}; en otra, ${flip ? a : b}. Si ganas por tener la estimación más alta, ¿dónde vale menos el objeto en promedio?`, options: [`En la de ${flip ? b : a}`, `En la de ${flip ? a : b}`, 'Igual'], answer: flip ? 0 : 1, why: `Con ${a}, la más alta se pasa unos ${Math.round((e * (a - 1)) / (a + 1))}. Con ${b}, unos ${Math.round((e * (b - 1)) / (b + 1))}. Ganar entre más gente es peor noticia.` }
  },
  ideas: (rnd) => card('ideas', rnd, IDEAS),
}
const school: School = {
  id: 'subasta', name: 'Subasta a ciegas', word: 'VALE',
  lede: 'Ganar una subasta también es una noticia: nadie más creyó que valiera tanto. VALE te hace pensar en eso antes de ofertar.',
  branches: [
    { letter: 'V', name: 'Valor', question: '¿Qué estimo y con cuánto error?', ideas: [
      { id: 'rango', title: 'Un rango, no un número', rule: 'Estimación ± error.', why: 'Tu número es una señal ruidosa del valor. El rango te recuerda cuánto puede fallar.', module: 'rango' },
      { id: 'comun', title: '¿Vale lo mismo para todos?', rule: 'Valor común: cuidado. Personal: tranquilo.', why: 'La maldición aparece cuando todos persiguen el mismo valor desconocido, como un terreno con petróleo.', module: 'tipos' },
      { id: 'error', title: 'Reducir el error vale dinero', rule: 'Mejor información, menos recorte.', why: 'Investigar antes no solo acierta más: te permite ofertar más sin riesgo.', module: 'recorte' },
    ] },
    { letter: 'A', name: 'Asume que ganas', question: 'Si gano, ¿qué significa?', ideas: [
      { id: 'seleccion', title: 'Gana quien más se pasa', rule: 'Ganar = tuve la estimación más alta.', why: 'Las estimaciones son imparciales una por una; la máxima, no.', module: 'maldicion' },
      { id: 'antes', title: 'Piénsalo antes', rule: 'Oferta como si ya hubieras ganado.', why: 'La información que da ganar llega tarde si la usas después. Hay que incluirla en la oferta.', module: 'maldicion' },
      { id: 'mas', title: 'Más rivales, peor noticia', rule: 'Mucha competencia: recorta más.', why: 'Es contraintuitivo: el instinto pide subir. Pero superar a siete exige más optimismo que superar a dos.', value: 'Con error 20: 2 personas, +7; 7 personas, +15', module: 'rivales' },
    ] },
    { letter: 'L', name: 'Limita', question: '¿Cuánto recorto?', ideas: [
      { id: 'margen', title: 'Recorta el margen entero', rule: 'Oferta = estimación − error.', why: 'Garantiza no perder nunca y se acerca a lo que se calcula como equilibrio con errores repartidos por igual.', module: 'recorte' },
      { id: 'equilibrio', title: 'Ni cero ni demasiado', rule: 'Recortar de más es no ganar nunca.', why: 'No perder es fácil: no oferto. El objetivo es ganar barato algunas veces.', module: 'recorte' },
      { id: 'peor', title: 'Mira el peor caso', rule: 'Oferta menos valor mínimo.', why: 'Te dice cuánto arriesgas antes de saber nada más.', module: 'rango' },
    ] },
    { letter: 'E', name: 'Espera', question: '¿Puedo dejar pasar esta?', ideas: [
      { id: 'cero', title: 'No ganar vale cero', rule: 'Cero es mejor que menos cinco.', why: 'Perder una subasta no cuesta nada. Ganarla mal, sí.', module: 'paciencia' },
      { id: 'racha', title: 'Las rondas no se deben nada', rule: 'Mi regla no cambia por la racha.', why: 'Subir para compensar es la vía más rápida hacia la maldición.', module: 'paciencia' },
      { id: 'vida', title: 'Está en todas partes', rule: 'Gané a todos: ¿qué vieron ellos?', why: 'Fichajes, compras de empresas, casas y contratos por concurso tienen la misma estructura.', module: 'tipos' },
    ] },
  ],
  decide: { title: 'Antes de escribir la oferta', lede: 'Cuatro pasos, siempre.', rungs: [
    { q: 'Escribe tu estimación y su error.', a: 'Un rango.' },
    { q: 'Supón que ganaste.', a: 'Tu estimación era la más alta.' },
    { q: 'Recorta el margen.', a: 'Más cuantos más rivales.' },
    { q: '¿Sigue mereciendo la pena?', a: 'Si no, deja pasar.' },
  ] },
  modules: [
    { id: 'rango', stage: 'Desde cero', title: 'Estimación y error', goal: 'Pensar en rangos y en el peor caso.', drills: ['rango', 'peor'], steps: [
      { text: 'Hay un cofre con un valor que nadie conoce. Cada persona recibe una estimación que puede fallar hacia arriba o hacia abajo.' },
      { text: 'Todos escriben una oferta en secreto. Gana la más alta y paga lo que ofreció. Los demás no pagan ni reciben nada.' },
      { text: 'Tu estimación es 70 y el error llega a 12. El valor está entre 58 y 82.' },
      { text: 'Si ofreces 70 y ganas, en el peor caso vale 58: pierdes 12. Si ofreces 58, no puedes perder.' },
    ] },
    { id: 'maldicion', stage: 'Asume que ganas', title: 'La maldición del ganador', goal: 'Ver por qué ganar suele salir caro.', drills: ['saldo', 'exceso'], steps: [
      { text: 'Cinco personas estiman un cofre que vale 60. Sus errores se compensan: el promedio queda cerca de 60.', fig: { head: ['Persona', 'Estimación'], rows: [['A', '52'], ['B', '66'], ['C', '58'], ['D', '71'], ['E', '55']] } },
      { text: 'Si cada una ofrece su estimación, gana D con 71 y pierde 11. No fue torpe: fue la que más se pasó.', fig: { head: ['Persona', 'Oferta'], rows: [['A', '52'], ['B', '66'], ['C', '58'], ['D', '71'], ['E', '55']] } },
      { text: 'Siempre gana alguien cuya estimación se pasó más que las otras. Ganar te selecciona por tu error.' },
      { text: 'Con errores repartidos por igual, el exceso medio de la más alta es error × (n − 1) ÷ (n + 1). Con error 12 y 5 personas, 8.' },
    ] },
    { id: 'rivales', stage: 'Asume que ganas', title: 'Más rivales, más cautela', goal: 'Ajustar según cuánta gente compite.', drills: ['compara', 'exceso'], steps: [
      { text: 'Error de 20. Con 2 personas, la más alta se pasa unos 7. Con 3, 10. Con 7, 15.' },
      { text: 'Cuanta más gente, más cerca está la estimación ganadora del error máximo.' },
      { text: 'El instinto dice: hay más competencia, tengo que subir. En valor común, la respuesta correcta es la contraria.' },
    ] },
    { id: 'recorte', stage: 'Limita', title: 'Cuánto recortar', goal: 'Aplicar una regla sencilla y saber por qué.', drills: ['guia', 'peor'], steps: [
      { text: 'Guía: ofrece tu estimación menos el margen de error completo.' },
      { text: 'Con ella nunca pierdes, porque el valor no puede estar por debajo. Y ganas algo casi siempre que te toca.' },
      { text: 'Recortar mucho más te deja sin ganar jamás. Recortar menos te da más victorias y peores.' },
      { text: 'La regla depende de que los errores se repartan por igual y los rivales también recorten. Si ellos ofrecen de más, déjalos ganar.' },
    ] },
    { id: 'tipos', stage: 'Valor', title: 'Dónde aparece', goal: 'Distinguir valor común de valor personal.', drills: ['ideas'], steps: [
      { text: 'Valor común: hay un número verdadero, igual para todos, que nadie conoce. Petróleo bajo un terreno, el rendimiento de un jugador, los ingresos futuros de una empresa.' },
      { text: 'Valor personal: cuánto lo disfrutas tú. Que otros ofrezcan menos no significa que te equivoques.' },
      { text: 'La mayoría de las compras mezcla ambos. Una casa te gusta, y además tendrá un precio de reventa.' },
      { text: 'Cuanto más pese la parte común, más atención merece lo que creen los demás.' },
    ] },
    { id: 'paciencia', stage: 'Espera', title: 'Dejar pasar', goal: 'Mantener la regla cuando apetece romperla.', drills: ['ideas', 'saldo'], steps: [
      { text: 'Perder una subasta se siente mal y cuesta 0. Ganarla de más se siente bien y cuesta dinero.' },
      { text: 'Tras varias rondas sin ganar aparece la prisa. Pero cada cofre es nuevo: tu regla no debe saber cuánto llevas.' },
      { text: 'Decide el límite antes de empezar y por escrito. En el momento, la competencia empuja a superarlo.' },
    ] },
    { id: 'todo', stage: 'Todo junto', title: 'VALE completo', goal: 'Aplicar los cuatro pasos sin guía.', drills: ['guia', 'compara', 'saldo', 'peor', 'ideas', 'exceso', 'guia', 'ideas'], steps: [
      { text: 'Valor, Asume que ganas, Limita, Espera. La segunda es la que casi todo el mundo se salta.' },
      { text: 'Llévala fuera: la próxima vez que ganes a varios competidores, pregunta qué sabían ellos.' },
    ] },
  ],
  note: 'Las cuentas suponen errores repartidos por igual y un valor idéntico para todos. En la realidad los errores tienen otras formas, pero la dirección del efecto es la misma.',
  after: 'En el juego, escribe tu estimación menos el error antes de mirar cuántos rivales hay. Después ajusta. Acabar con ganancia ya supera el nivel.',
  Figure: TableFig,
  make: (kind, rnd) => MAKE[kind](rnd),
}
export default school

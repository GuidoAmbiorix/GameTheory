import type { Drill, Rnd, School } from '@/modules/school/types'
import { card, choice, dec, numbers, pct, pick, span, type Card } from '@/modules/school/kit'
import { atLeast, count, higher, roll, truth, type Bid } from '../logic/liar'
import TableFig from './figs/TableFig.vue'

const FACE = ['', 'unos', 'doses', 'treses', 'cuatros', 'cincos', 'seises']
const ONE = ['', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis']
const say = (b: Bid) => `${b.n} ${b.n === 1 ? ONE[b.face] : FACE[b.face]}`
const table = (mine: number[], hidden: number) => ({ dice: [{ label: 'Rival (ocultos)', dice: Array(hidden).fill(0) }, { label: 'Tus dados', dice: mine }] })
const IDEAS: Card[] = [
  ['El rival apuesta treses y sabes que casi nunca farolea. ¿Qué haces con tu estimación de treses?', ['Subirla bastante', 'Dejarla igual', 'Bajarla'], 0, 'Quien no farolea apuesta lo que tiene. Su apuesta equivale casi a enseñar un dado.'],
  ['El rival apuesta números al azar. ¿Cuánto informa su apuesta?', ['Nada', 'Mucho', 'Que no los tiene'], 0, 'Si apuesta lo mismo tenga lo que tenga, solo quedan las probabilidades.'],
  ['Siempre abres con tu número más repetido. ¿Qué problema tiene?', ['Le dices al rival qué tienes', 'Es ilegal', 'Ninguno'], 0, 'En cuanto lo note, sumará tus dados a los suyos. Variar de vez en cuando protege la información.'],
  ['La apuesta actual tiene 45 % de ser cierta. La más segura que puedes hacer tiene 30 %. Mirando solo eso, ¿qué rinde más?', ['Llamar mentira', 'Subir', 'Da igual'], 0, 'Llamar gana 55 % de las veces. Subir a algo que es cierto 30 % depende de que te crean.'],
  ['¿Cuándo es mejor un farol?', ['Cuando el rival todavía no tiene motivo para llamar', 'Cuando la apuesta ya es casi imposible', 'Siempre al final'], 0, 'Una apuesta creíble obliga al otro a subir a terreno peor. Una increíble se llama y se pierde.'],
  ['Pierdes una ronda llamando mentira con 70 % de tener razón. ¿Qué cambias?', ['Nada: era buena decisión', 'Llamaré menos', 'Creeré siempre'], 0, 'Tres de cada diez veces sale mal. Se corrige la regla solo si falla en muchas rondas.'],
]
const MAKE: Record<string, (rnd: Rnd) => Drill | null> = {
  mayor: (rnd) => {
    const a = { n: span(rnd, 1, 4), face: span(rnd, 1, 6) }
    const all = Array.from({ length: 30 }, () => ({ n: Math.max(1, a.n + span(rnd, -1, 1)), face: span(rnd, 1, 6) }))
    const good = all.find((b) => higher(b, a))
    const bad = [...new Set(all.filter((b) => !higher(b, a)).map(say))]
    if (!good || bad.length < 2) return null
    return { kind: 'mayor', q: `La apuesta es «${say(a)}». ¿Cuál puedes hacer tú?`, ...choice(rnd, say(good), bad), why: 'Debes subir la cantidad, o mantenerla con un número más alto. Bajar la cantidad nunca vale.' }
  },
  verdad: (rnd) => {
    const [a, b] = [roll(span(rnd, 3, 5), rnd), roll(span(rnd, 3, 5), rnd)]
    const f = span(rnd, 1, 6)
    const real = count(a, f) + count(b, f)
    const n = Math.max(1, real + span(rnd, -1, 1))
    return { kind: 'verdad', q: `Se levantan los vasos. La apuesta era «${say({ n, face: f })}». ¿Era cierta?`, fig: { dice: [{ label: 'Rival', dice: b }, { label: 'Tus dados', dice: a }] }, options: ['Cierta', 'Mentira'], answer: real >= n ? 0 : 1, why: `Hay ${real} en total. La apuesta dice «al menos ${n}»: ${real >= n ? 'se cumple' : 'no llega'}.` }
  },
  espera: (rnd) => {
    const hidden = pick(rnd, [3, 6, 6, 12])
    const mine = roll(span(rnd, 3, 6), rnd)
    const f = pick(rnd, mine)
    const c = count(mine, f)
    const v = c + hidden / 6
    return { kind: 'espera', q: `El rival esconde ${hidden} dados. ¿Cuántos ${FACE[f]} esperas en total, de media?`, fig: { dice: [{ label: 'Tus dados', dice: mine }] }, ...numbers(rnd, v, 0.5, 0, 99, (x) => dec(x, Number.isInteger(x) ? 0 : 1)), why: `Tuyos ${c}, más ${hidden} × 1/6 = ${dec(hidden / 6, hidden === 3 ? 1 : 0)} ocultos.` }
  },
  falta: (rnd) => {
    const mine = roll(span(rnd, 3, 5), rnd)
    const f = span(rnd, 1, 6)
    const c = count(mine, f)
    const n = c + span(rnd, 0, 3)
    if (!n) return null
    return { kind: 'falta', q: `Apuesta: «${say({ n, face: f })}». ¿Cuántos tiene que tener el rival para que sea cierta?`, fig: table(mine, 4), ...numbers(rnd, n - c, 1, 0), why: `${n} − ${c} tuyos = ${n - c}.${n === c ? ' Ya la cumples tú solo: es cierta seguro.' : ''}` }
  },
  prob: (rnd) => {
    const n = span(rnd, 2, 6)
    const k = span(rnd, 1, 2)
    const p = atLeast(n, k)
    return { kind: 'prob', q: `Con ${n} dados ocultos, ¿qué probabilidad hay de que salga al menos ${k === 1 ? 'uno' : 'dos'} del número que buscas?`, ...choice(rnd, pct(p), [2, 3, 4, 5, 6].flatMap((x) => [1, 2].map((y) => atLeast(x, y))).filter((x) => Math.abs(x - p) > 0.05).map(pct)), why: k === 1 ? `Que no salga ninguno: (5/6)^${n} = ${pct(1 - p)}. Lo contrario, ${pct(p)}. No es ${n} × 1/6: eso cuenta dos veces los casos con repetidos.` : `Al menos uno: ${pct(atLeast(n, 1))}. Exactamente uno: ${pct(atLeast(n, 1) - p)}. Quitándolo queda ${pct(p)}.` }
  },
  decide: (rnd) => {
    const mine = roll(span(rnd, 3, 5), rnd)
    const hidden = span(rnd, 3, 6)
    const b = { n: span(rnd, 1, 4), face: span(rnd, 1, 6) }
    const p = truth(mine, hidden, b)
    if (Math.abs(p - 0.5) < 0.12 || p === 1 || p < 0.02) return null
    const need = b.n - count(mine, b.face)
    return { kind: 'decide', q: `El rival dice «${say(b)}». Mirando solo los números, ¿es más probable cierto o mentira?`, fig: table(mine, hidden), options: ['Cierto', 'Mentira'], answer: p > 0.5 ? 0 : 1, why: `Necesita al menos ${need} entre ${hidden} dados: ${pct(p)}.` }
  },
  senal: (rnd) => {
    const hidden = pick(rnd, [2, 3, 4])
    const has = atLeast(hidden, 1)
    const t = pick(rnd, [60, 70, 80])
    const l = pick(rnd, [10, 20, 30])
    const post = (has * t) / (has * t + (1 - has) * l)
    return { kind: 'senal', q: `Con ${hidden} dados, el rival tiene algún seis ${pct(has)} de las veces. Si tiene, apuesta seises ${t} %; si no, ${l} %. Acaba de apostar seises. ¿Probabilidad de que tenga alguno?`, ...choice(rnd, pct(post), [has, t / 100, post + 0.13, post - 0.12, 1 - post].filter((x) => x > 0.02 && x < 0.99 && Math.abs(x - post) > 0.04).map(pct)), why: `Con seis: ${pct(has)} × ${t} % = ${pct((has * t) / 100)}. Sin seis: ${pct(1 - has)} × ${l} % = ${pct(((1 - has) * l) / 100)}. ${dec(has * t, 0)} ÷ ${dec(has * t + (1 - has) * l, 0)} = ${pct(post)}.` }
  },
  ideas: (rnd) => card('ideas', rnd, IDEAS),
}
const school: School = {
  id: 'mentiroso', name: 'Dados del mentiroso', word: 'CUBO',
  lede: 'Apuestas sobre dados que no ves. CUBO pone orden: primero lo tuyo, luego la probabilidad, luego lo que dice el otro, y solo entonces decides.',
  branches: [
    { letter: 'C', name: 'Cuenta', question: '¿Cuántos tengo yo?', ideas: [
      { id: 'mios', title: 'Resta los tuyos', rule: 'Lo que pide − lo que tengo = lo que debe tener él.', why: 'Convierte una apuesta grande en una pregunta pequeña sobre sus dados.', module: 'contar' },
      { id: 'segura', title: 'La apuesta segura', rule: 'Si la cumplo yo solo, no puede fallar.', why: 'Conocerla te da un suelo: cualquier cosa por debajo es gratis.', module: 'contar' },
      { id: 'subir', title: 'Qué se puede subir', rule: 'Más cantidad, o mismo número y cara más alta.', why: 'Saber las apuestas disponibles evita acorralarte sin darte cuenta.', module: 'reglas' },
    ] },
    { letter: 'U', name: 'Un sexto', question: '¿Qué esperar de los ocultos?', ideas: [
      { id: 'sexto', title: 'Uno de cada seis', rule: 'Ocultos ÷ 6 = los que esperas.', why: 'Cada dado muestra tu número con probabilidad 1/6. El promedio es la primera referencia.', module: 'sexto' },
      { id: 'almenos', title: 'El promedio no garantiza', rule: 'Calcula que no salga ninguno y resta.', why: 'Con seis dados esperas uno, pero una de cada tres veces no hay ninguno.', value: 'Al menos uno: 42 % con 3 dados, 52 % con 4, 67 % con 6', module: 'probabilidad' },
      { id: 'dos', title: 'Dos es mucho pedir', rule: 'Dos ocultos: raro por debajo de seis dados.', why: 'La probabilidad cae deprisa al pedir uno más.', value: 'Al menos dos: 7 % con 3 dados, 13 % con 4, 26 % con 6', module: 'probabilidad' },
    ] },
    { letter: 'B', name: 'Busca la señal', question: '¿Qué revela su apuesta?', ideas: [
      { id: 'senal', title: 'Apostar delata', rule: 'Apuesta cincos: quizá tiene cincos.', why: 'La mayoría apuesta lo que ve. Eso sube la probabilidad por encima de 1/6.', module: 'senales' },
      { id: 'honesto', title: 'Según cuánto miente', rule: 'Farolea mucho: escucha poco.', why: 'La fuerza de la señal es la diferencia entre lo que hace con el dado y sin él.', module: 'senales' },
      { id: 'mia', title: 'Tú también hablas', rule: 'Si solo digo lo que tengo, me leen.', why: 'Un farol de vez en cuando protege todas tus apuestas verdaderas.', module: 'farol' },
    ] },
    { letter: 'O', name: 'Opta', question: '¿Subo o llamo mentira?', ideas: [
      { id: 'compara', title: 'Compara las dos salidas', rule: '¿Qué falla menos: su apuesta o la mía?', why: 'No basta con que su apuesta sea dudosa: subir puede ser aún peor, o mejor.', module: 'decidir' },
      { id: 'pasa', title: 'Pasa el problema', rule: 'Sube a algo creíble que lo deje sin espacio.', why: 'Cada subida acerca la apuesta al límite. Conviene que el límite lo cruce él.', module: 'decidir' },
      { id: 'juzga', title: 'Juzga la decisión', rule: '70 % también falla.', why: 'Cambiar de regla por una mala tirada te hace peor.', module: 'farol' },
    ] },
  ],
  decide: { title: 'En tu turno', lede: 'Baja y detente donde se cumpla.', rungs: [
    { q: '¿La cumplo yo solo?', a: 'Es cierta: sube.' },
    { q: '¿Cuántos debe tener él, y es probable?', a: 'Por debajo de la mitad, sospecha.' },
    { q: '¿Su apuesta cambia ese número?', a: 'Súbelo si suele decir la verdad.' },
    { q: '¿Tengo una subida mejor que llamar?', a: 'Si no, mentira.' },
  ] },
  modules: [
    { id: 'reglas', stage: 'Desde cero', title: 'Las reglas', goal: 'Saber qué apuestas valen y cuándo son ciertas.', drills: ['mayor', 'verdad'], steps: [
      { text: 'Cada jugador tira sus dados bajo un vaso. Ves los tuyos; los del otro, no.', fig: table([2, 3, 5, 5], 4) },
      { text: 'Una apuesta habla de todos los dados juntos: «3 cincos» significa que hay al menos tres entre los dos.', fig: table([2, 3, 5, 5], 4) },
      { text: 'El siguiente sube la apuesta o dice «mentira». Subir es aumentar la cantidad, o mantenerla con un número más alto.' },
      { text: 'Al decir «mentira» se levantan los vasos. Si la apuesta era cierta, pierde quien dudó. Si no, quien la hizo.' },
      { text: 'Aquí el uno es un número más. En muchas mesas funciona como comodín: pregunta antes de jugar.' },
    ] },
    { id: 'contar', stage: 'Cuenta', title: 'Primero lo tuyo', goal: 'Convertir la apuesta en una pregunta sobre el rival.', drills: ['falta'], steps: [
      { text: 'Te dicen «3 cincos» y tienes dos. La pregunta de verdad es: ¿tiene él al menos uno?', fig: table([2, 3, 5, 5], 4) },
      { text: 'Si dicen «3 treses» y tienes uno, él necesita dos. Mucho más difícil.', fig: table([2, 3, 5, 5], 4) },
      { text: 'Si dicen «2 cincos», ya es cierta. No la llames nunca.' },
    ] },
    { id: 'sexto', stage: 'Un sexto', title: 'Uno de cada seis', goal: 'Estimar el total de un vistazo.', drills: ['espera'], steps: [
      { text: 'Cada dado oculto muestra tu número una de cada seis veces. Con seis dados ocultos, esperas uno.' },
      { text: 'Suma los tuyos. Dos cincos y seis ocultos: esperas tres en total.', fig: { dice: [{ label: 'Tus dados', dice: [1, 5, 5, 6] }] } },
      { text: 'Las apuestas cerca de ese número son discutibles. Bastante por encima, sospechosas.' },
    ] },
    { id: 'probabilidad', stage: 'Un sexto', title: 'Al menos uno, al menos dos', goal: 'Memorizar las pocas cifras que importan.', drills: ['prob', 'decide'], steps: [
      { text: 'Para «al menos uno» calcula lo contrario: que no salga ninguno. Un dado falla 5 de 6 veces; cuatro dados, (5/6)⁴ = 48 %.' },
      { text: 'Entonces al menos uno con cuatro dados: 52 %. Casi una moneda.' },
      { text: 'Tabla para la cabeza.', fig: { head: ['Ocultos', 'Al menos 1', 'Al menos 2'], rows: [2, 3, 4, 5, 6].map((n) => [String(n), pct(atLeast(n, 1)), pct(atLeast(n, 2))]) } },
      { text: 'El error típico es sumar: cuatro dados, cuatro sextos, 67 %. No: algunos casos traen dos y se cuentan doble.' },
    ] },
    { id: 'senales', stage: 'Busca la señal', title: 'Lo que dice el otro', goal: 'Ajustar la probabilidad con su apuesta.', drills: ['senal', 'ideas'], steps: [
      { text: 'Hasta aquí tratabas sus dados como desconocidos. Pero él los ve, y elige qué decir.' },
      { text: 'Con tres dados tiene algún seis 42 % de las veces. Si con seis apuesta seises 80 % y sin seis 20 %, al oírlo subes a 74 %.' },
      { text: 'Si farolea igual con y sin seises, el número se queda en 42 %.' },
      { text: 'Observa qué enseña al levantar el vaso. Ahí descubres cuánto miente.' },
    ] },
    { id: 'decidir', stage: 'Opta', title: 'Subir o llamar', goal: 'Comparar tus dos salidas.', drills: ['decide', 'ideas'], steps: [
      { text: 'Calcula qué probabilidad hay de que su apuesta sea falsa. Eso es lo que ganas llamando.' },
      { text: 'Calcula tu mejor subida. Es buena si es cierta con más frecuencia que esa, o si él la creerá y tendrá que subir.' },
      { text: 'Cuando las dos son malas, elige la menos mala. No hay apuesta perfecta en las últimas subidas.' },
      { text: 'Cuantos menos dados quedan, más pesa lo que ves y menos lo que supones.' },
    ] },
    { id: 'farol', stage: 'Busca la señal', title: 'Tus propios faroles', goal: 'Mentir lo justo para que no te lean.', drills: ['ideas', 'senal'], steps: [
      { text: 'Si siempre dices la verdad, tus apuestas son dados destapados.' },
      { text: 'Farolea pronto y bajo, donde una apuesta de un número que no tienes aún es creíble.' },
      { text: 'No farolees por costumbre ni por enfado. Si lo haces demasiado, llamará siempre.' },
      { text: 'Es la misma idea del farol en póker: una proporción que el otro no pueda aprovechar.' },
    ] },
    { id: 'todo', stage: 'Todo junto', title: 'CUBO completo', goal: 'Pasar por las cuatro miradas en segundos.', drills: ['decide', 'senal', 'falta', 'prob', 'ideas', 'decide', 'espera', 'decide'], steps: [
      { text: 'Cuenta, Un sexto, Busca la señal, Opta. En ese orden: si empiezas por la historia del rival, creerás de más.' },
      { text: 'Es la receta general para decidir con información oculta: lo que sé, lo que es frecuente, lo que me dicen, y qué hago.' },
    ] },
  ],
  note: 'Las probabilidades son exactas para dados justos y sin comodines. Cuánto informa una apuesta depende de cada rival: eso hay que observarlo.',
  after: 'En el juego, di el porcentaje en tu cabeza antes de decidir. En los niveles altos la máquina deduce tus dados: ahí empieza a importar el farol.',
  Figure: TableFig,
  make: (kind, rnd) => MAKE[kind](rnd),
}
export default school

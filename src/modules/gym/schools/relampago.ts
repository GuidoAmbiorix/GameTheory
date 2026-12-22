import type { Drill, Rnd, School } from '@/modules/school/types'
import { card, choice, pick, span, type Card } from '@/modules/school/kit'
import { bestCol, dominantCol, dominantRow, makePuzzle, nashCells, type Grid, type Kind } from '../logic/matrix'
import TableFig from './figs/TableFig.vue'

const frac = (a: number, b: number) => { const g = (x: number, y: number): number => (y ? g(y, x % y) : x); const d = g(a, b); return `${a / d} de cada ${b / d}` }
const puzzle = (kind: Kind, q: string) => (rnd: Rnd): Drill => { const p = makePuzzle(kind, rnd); return { kind, q, fig: { matrix: { a: p.a, b: p.b, col: p.col } }, options: p.options, answer: p.answer, why: p.why } }
/** Matriz al azar sin empates que cumpla la condición. */
function grid(rnd: Rnd, ok: (a: Grid, b: Grid) => boolean): { a: Grid; b: Grid } | null {
  const g = (): Grid => [[span(rnd, 1, 9), span(rnd, 1, 9)], [span(rnd, 1, 9), span(rnd, 1, 9)]]
  for (let k = 0; k < 4000; k++) {
    const [a, b] = [g(), g()]
    if (a[0][0] !== a[1][0] && a[0][1] !== a[1][1] && b[0][0] !== b[0][1] && b[1][0] !== b[1][1] && ok(a, b)) return { a, b }
  }
  return null
}
const IDEAS: Card[] = [
  ['En un equilibrio de Nash, ¿qué es seguro?', ['Nadie mejora cambiando él solo', 'Es lo mejor para los dos', 'Los dos ganan lo mismo'], 0, 'Solo habla de cambios individuales. En el dilema del prisionero el equilibrio es peor para ambos que cooperar.'],
  ['Tienes una estrategia dominante. ¿Necesitas adivinar qué hará el otro?', ['No', 'Sí, siempre', 'Solo si hay equilibrio'], 0, 'Es la mejor respuesta a todo lo que pueda hacer. Por eso conviene buscarla primero.'],
  ['Un juego tiene dos equilibrios puros. ¿Qué falta para saber qué pasará?', ['Coordinación: acuerdo, costumbre o punto focal', 'Más cálculo', 'Nada, se juega el mejor'], 0, 'La matriz no dice cuál se elige. Hace falta algo externo que alinee las expectativas.'],
  ['No hay equilibrio en estrategias puras. ¿Qué significa?', ['Que conviene no ser predecible', 'Que no hay solución', 'Que ambos pierden'], 0, 'Siempre existe al menos un equilibrio si se permiten mezclas. Lo demostró John Nash para juegos finitos.'],
  ['Al mezclar, ¿para qué eliges tus proporciones?', ['Para que al otro le dé igual', 'Para que a mí me dé igual', 'Para sorprender una vez'], 0, 'Tu mezcla se calcula con los pagos del rival. Si él prefiriera una opción, te estaría explotando.'],
]
const MAKE: Record<string, (rnd: Rnd) => Drill | null> = {
  leer: (rnd) => {
    const g = grid(rnd, () => true)!
    const [r, c] = [span(rnd, 0, 1), span(rnd, 0, 1)]
    const me = rnd() < 0.5
    const v = (me ? g.a : g.b)[r][c]
    return { kind: 'leer', q: `Juegas ${['Arriba', 'Abajo'][r]} y el rival ${['Izquierda', 'Derecha'][c]}. ¿Cuánto ${me ? 'ganas tú' : 'gana el rival'}?`, fig: { matrix: g }, ...choice(rnd, String(v), [...g.a.flat(), ...g.b.flat()].map(String)), why: `En esa casilla: ${g.a[r][c]} para ti y ${g.b[r][c]} para el rival. El primer número siempre es tuyo.` }
  },
  respuesta: puzzle('respuesta', 'El rival jugará la columna marcada. ¿Tu mejor respuesta?'),
  dominante: puzzle('dominante', '¿Tienes una estrategia dominante?'),
  rival: puzzle('rival', 'El rival piensa. ¿Qué te conviene jugar?'),
  nash: puzzle('nash', '¿Dónde está el equilibrio de Nash?'),
  suya: (rnd) => {
    const want = pick(rnd, [0, 1, null])
    const g = grid(rnd, (_, b) => dominantCol(b) === want)
    return g && { kind: 'suya', q: '¿Tiene el rival una columna dominante?', fig: { matrix: g }, options: ['Izquierda', 'Derecha', 'Ninguna'], answer: want ?? 2, why: `Compara los segundos números en horizontal. Arriba prefiere ${['Izquierda', 'Derecha'][bestCol(g.b, 0)]}; abajo, ${['Izquierda', 'Derecha'][bestCol(g.b, 1)]}.` }
  },
  cuantos: (rnd) => {
    const want = span(rnd, 0, 2)
    const g = grid(rnd, (a, b) => nashCells(a, b).length === want)
    return g && { kind: 'cuantos', q: '¿Cuántos equilibrios puros hay?', fig: { matrix: g }, options: ['Ninguno', 'Uno', 'Dos'], answer: want, why: want ? `Están en ${nashCells(g.a, g.b).map(([r, c]) => `${['Arriba', 'Abajo'][r]}–${['Izquierda', 'Derecha'][c]}`).join(' y ')}: ahí los dos están dando su mejor respuesta.` : 'En cada casilla alguien prefiere cambiar.' }
  },
  mezcla: (rnd) => {
    const g = grid(rnd, (a, b) => { const x = a[1][1] - a[0][1]; const y = a[0][0] - a[1][0] + x; return !nashCells(a, b).length && dominantRow(a) === null && [2, 3, 4, 5].includes(Math.abs(y)) && x / y > 0 && x / y < 1 })
    if (!g) return null
    const x = Math.abs(g.a[1][1] - g.a[0][1])
    const y = Math.abs(g.a[0][0] - g.a[1][0]) + x
    return { kind: 'mezcla', q: '¿Con qué frecuencia debe jugar Izquierda el rival para que a ti te dé igual arriba o abajo?', fig: { matrix: { a: g.a } }, ...choice(rnd, frac(x, y), [[y - x, y], [1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [2, 5], [3, 5]].map(([p, q]) => frac(p, q))), why: `Diferencia en Izquierda: ${y - x}. En Derecha: ${x}. Se equilibran cuando Izquierda sale ${frac(x, y)}: la columna con más diferencia debe salir menos.` }
  },
  ideas: (rnd) => card('ideas', rnd, IDEAS),
}
const A: Grid = [[3, 0], [5, 1]]
const B: Grid = [[3, 5], [0, 1]]
const M = { matrix: { a: A, b: B } }
const COORD = { matrix: { a: [[4, 0], [0, 2]] as Grid, b: [[2, 0], [0, 4]] as Grid } }
const PENNY = { matrix: { a: [[3, 1], [1, 3]] as Grid, b: [[1, 3], [3, 1]] as Grid } }
const school: School = {
  id: 'relampago', name: 'Relámpago', word: 'NASH',
  lede: 'Una matriz de cuatro casillas contiene casi toda la teoría de juegos básica. NASH te dice dónde poner los ojos y en qué orden.',
  branches: [
    { letter: 'N', name: 'Números míos', question: '¿Qué me conviene en cada columna?', ideas: [
      { id: 'primero', title: 'El primer número es mío', rule: 'Yo comparo en vertical.', why: 'Elijo fila. Dentro de una columna, el rival ya está fijo y solo cambia lo que hago yo.', module: 'leer' },
      { id: 'respuesta', title: 'Mejor respuesta', rule: 'Columna fija, número mayor.', why: 'Es el átomo de todo lo demás: el equilibrio se construye con dos de estas.', module: 'respuesta' },
      { id: 'dominante', title: '¿Gana siempre la misma fila?', rule: 'Mejor en las dos columnas: dominante.', why: 'Si existe, se acabó el problema: no necesitas adivinar nada.', module: 'dominante' },
    ] },
    { letter: 'A', name: 'Anticipa', question: '¿Qué le conviene al otro?', ideas: [
      { id: 'segundo', title: 'Él compara en horizontal', rule: 'Fila fija, segundo número mayor.', why: 'Elige columna. El error más común es mirar sus pagos en vertical.', module: 'rival' },
      { id: 'sudominante', title: 'Si él tiene dominante, úsala', rule: 'Tacha su otra columna y responde.', why: 'Un rival racional no jugará lo dominado. La matriz se queda en una sola columna.', module: 'rival' },
      { id: 'zapatos', title: 'Sus pagos, no los míos', rule: '¿Qué haría yo con sus números?', why: 'Suponer que quiere lo mismo que tú, o que quiere dañarte, lleva a respuestas falsas.', module: 'rival' },
    ] },
    { letter: 'S', name: 'Sin arrepentirse', question: '¿En qué casilla nadie cambiaría solo?', ideas: [
      { id: 'marca', title: 'Marca y cruza', rule: 'Dos marcas en una casilla: equilibrio.', why: 'Marca tu mejor número de cada columna y el suyo de cada fila. Es mecánico y no falla.', module: 'equilibrio' },
      { id: 'nobueno', title: 'Equilibrio no es lo mejor', rule: 'Estable no significa bueno.', why: 'Los dos pueden estar atrapados en un resultado peor que otro posible.', module: 'equilibrio' },
      { id: 'varios', title: 'Puede haber dos', rule: 'Dos equilibrios: hace falta coordinarse.', why: 'La matriz no elige. Lo hacen la costumbre, un acuerdo o lo que más destaque.', module: 'varios' },
    ] },
    { letter: 'H', name: 'Halla la mezcla', question: '¿Y si ninguna casilla es estable?', ideas: [
      { id: 'mezcla', title: 'No ser predecible', rule: 'Sin equilibrio puro, mezcla.', why: 'Si te pueden adivinar, te explotan. La salida es elegir al azar con proporciones calculadas.', module: 'mezcla' },
      { id: 'igual', title: 'Que al otro le dé igual', rule: 'Mis proporciones salen de sus pagos.', why: 'Si el rival prefiriera una de sus opciones, es que tu mezcla se puede explotar.', module: 'mezcla' },
      { id: 'diferencias', title: 'El atajo de las diferencias', rule: 'La diferencia de una columna da el peso de la otra.', why: 'Convierte la ecuación en dos restas.', module: 'mezcla' },
    ] },
  ],
  decide: { title: 'Orden de lectura', lede: 'Detente en cuanto tengas respuesta.', rungs: [
    { q: '¿Tengo fila dominante?', a: 'Juégala.' },
    { q: '¿Tiene él columna dominante?', a: 'Responde a ella.' },
    { q: '¿Hay casilla con dos marcas?', a: 'Es el equilibrio. Si hay dos, busca cómo coordinar.' },
    { q: '¿Ninguna?', a: 'Mezcla.' },
  ] },
  modules: [
    { id: 'leer', stage: 'Desde cero', title: 'Leer la matriz', goal: 'Encontrar cualquier pago sin dudar.', drills: ['leer'], steps: [
      { text: 'Tú eliges fila: Arriba o Abajo. El rival, columna: Izquierda o Derecha. Los dos a la vez, sin ver al otro.', fig: M },
      { text: 'Cada casilla tiene dos pagos. El primero es tuyo; el segundo, del rival. Más es mejor.', fig: M },
      { text: 'Si juegas Abajo y él Izquierda, tú ganas 5 y él 0.', fig: M },
      { text: 'Los números no son dinero necesariamente: resumen cuánto prefiere cada uno ese resultado.' },
    ] },
    { id: 'respuesta', stage: 'Números míos', title: 'Mejor respuesta', goal: 'Contestar a una columna en un segundo.', drills: ['respuesta'], steps: [
      { text: 'Supón que ya sabes su columna. Tapa la otra con la mano.', fig: { matrix: { a: A, b: B, col: 0 } } },
      { text: 'Compara solo tus dos números de esa columna: 3 arriba y 5 abajo. Tu mejor respuesta es Abajo.', fig: { matrix: { a: A, b: B, col: 0 } } },
      { text: 'No mires los pagos del rival en este paso. No cambian lo que te conviene.' },
    ] },
    { id: 'dominante', stage: 'Números míos', title: 'Estrategia dominante', goal: 'Detectar cuándo no hace falta adivinar.', drills: ['dominante'], steps: [
      { text: 'Haz la comparación en las dos columnas. Izquierda: 5 gana a 3. Derecha: 1 gana a 0. Siempre Abajo.', fig: M },
      { text: 'Abajo es dominante: mejor haga lo que haga el otro.' },
      { text: 'Si en una columna gana Arriba y en la otra Abajo, no tienes dominante. Entonces importa qué hará él.', fig: COORD },
    ] },
    { id: 'rival', stage: 'Anticipa', title: 'Ponerse en su lugar', goal: 'Usar los pagos del otro para decidir.', drills: ['suya', 'rival'], steps: [
      { text: 'Él elige columna, así que compara en horizontal, dentro de cada fila, los segundos números.', fig: M },
      { text: 'Arriba: 5 a la derecha contra 3. Abajo: 1 contra 0. Le conviene Derecha en las dos filas: es su dominante.', fig: M },
      { text: 'Tacha Izquierda. Ahora solo compara tus números de Derecha.', fig: { matrix: { a: A, b: B, col: 1 } } },
      { text: 'Este paso supone que él entiende su juego. Con alguien que juega al azar, vuelve a mirar qué suele hacer.' },
    ] },
    { id: 'equilibrio', stage: 'Sin arrepentirse', title: 'Equilibrio de Nash', goal: 'Encontrarlo marcando y cruzando.', drills: ['nash'], steps: [
      { text: 'Marca tu mejor número en cada columna. Marca el mejor de él en cada fila.', fig: M },
      { text: 'La casilla con las dos marcas es un equilibrio. Aquí, Abajo–Derecha, con 1 y 1.', fig: M },
      { text: 'Nadie gana cambiando solo. Pero Arriba–Izquierda daba 3 y 3. Estable y mala: es el dilema del prisionero.', fig: M },
      { text: 'Para salir de ahí hay que cambiar el juego: repetirlo, castigar, firmar contratos o cambiar los pagos.' },
    ] },
    { id: 'varios', stage: 'Sin arrepentirse', title: 'Ninguno, uno o dos', goal: 'Contar equilibrios y saber qué implica.', drills: ['cuantos', 'ideas'], steps: [
      { text: 'Aquí hay dos equilibrios: Arriba–Izquierda y Abajo–Derecha. Cada uno prefiere uno distinto.', fig: COORD },
      { text: 'El problema ya no es calcular, sino coordinarse. Quien se compromete primero suele llevarse el suyo.' },
      { text: 'Y aquí no hay ninguno: en cada casilla alguien quiere moverse.', fig: PENNY },
    ] },
    { id: 'mezcla', stage: 'Halla la mezcla', title: 'Estrategia mixta', goal: 'Calcular la proporción que nadie explota.', drills: ['mezcla'], steps: [
      { text: 'Tú quieres coincidir y él no. Si juegas siempre lo mismo, te gana siempre.', fig: PENNY },
      { text: '¿Con qué frecuencia debe jugar él Izquierda para que te dé igual? Calcula la diferencia entre tus dos números de cada columna.', fig: { matrix: { a: [[5, 1], [2, 3]] } } },
      { text: 'Izquierda: 5 − 2 = 3. Derecha: 3 − 1 = 2. El peso de Izquierda es la diferencia de Derecha: 2 de cada 5.', fig: { matrix: { a: [[5, 1], [2, 3]] } } },
      { text: 'Compruébalo. Arriba: 2/5 × 5 + 3/5 × 1 = 2,6. Abajo: 2/5 × 2 + 3/5 × 3 = 2,6. Da igual.' },
      { text: 'Tiene sentido: la columna donde más te juegas debe salir menos.' },
    ] },
    { id: 'todo', stage: 'Todo junto', title: 'NASH completo', goal: 'Elegir la pregunta correcta sin que te la digan.', drills: ['dominante', 'rival', 'nash', 'cuantos', 'respuesta', 'mezcla', 'ideas', 'nash'], steps: [
      { text: 'Números míos, Anticipa, Sin arrepentirse, Halla la mezcla. Muchas matrices se resuelven en los dos primeros pasos.' },
      { text: 'La velocidad llega sola cuando los ojos van siempre en el mismo orden. No la fuerces.' },
    ] },
  ],
  note: 'Son definiciones y cálculos exactos. Que la gente real juegue el equilibrio es otra cuestión: a menudo no lo hace, sobre todo la primera vez.',
  after: 'En Relámpago, usa el orden de lectura en cada matriz. Si fallas por prisa, baja un nivel: primero el orden, después la velocidad.',
  Figure: TableFig,
  make: (kind, rnd) => MAKE[kind](rnd),
}
export default school

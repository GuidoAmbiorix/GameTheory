import type { Drill, Rnd, School } from '@/modules/school/types'
import { card, choice, int, list, mix, pick, span, type Card } from '@/modules/school/kit'
import { makeTree, type Tree } from '../trains/engine'
import { PACKS } from '../trains/ideas'
import TreeFig from './figs/TreeFig.vue'
import TableFig from './figs/TableFig.vue'
import { defineComponent, h } from 'vue'

const L = 'ABCDEFGH'
type Set01 = Record<number, number>
const random = (t: Tree, rnd: Rnd): Set01 => Object.fromEntries(t.switches.map((id) => [id, int(rnd, 2)]))
/** Cambios que pisa el tren hasta una estación y rama que necesita en cada uno. */
export const routeTo = (t: Tree, station: number) => {
  const out: { id: number; label: number; need: number }[] = []
  for (let n = t.nodes[t.stations[station]]; n.parent >= 0; n = t.nodes[n.parent]) { const p = t.nodes[n.parent]; if (p.kind === 'switch') out.unshift({ id: p.id, label: p.label!, need: p.children.indexOf(n.id) }) }
  return out
}
export function arrives(t: Tree, set: Set01) {
  let n = t.nodes[t.nodes[0].children[0]]
  while (n.kind === 'switch') n = t.nodes[n.children[set[n.id]]]
  return n.station!
}
const name = (xs: number[]) => (xs.length ? list([...xs].sort((a, b) => a - b)) : 'ninguno')

const FLOW: Card[] = [
  ['Dos trenes pasarán por el mismo cambio hacia lados distintos. ¿Cuándo lo mueves?', ['Cuando el primero ya pasó', 'Lo antes posible', 'Cuando llega el segundo'], 0, 'Si lo mueves antes, desvías al primero. Si esperas al último instante, cualquier retraso te cuesta el segundo.'],
  ['Un tren ya pasó su último cambio. ¿Cuánta atención merece?', ['Ninguna', 'La misma', 'Más que los otros'], 0, 'Su destino está decidido. Seguir mirándolo le quita tiempo a los que aún dependen de ti.'],
  ['Un tren acaba de salir y todos sus cambios ya están bien puestos. ¿Qué haces?', ['Paso al siguiente tren', 'Lo sigo hasta que llegue', 'Vuelvo a tocar los cambios'], 0, 'Basta recordar no tocar esos cambios antes de que pase.'],
  ['Un tren ya va hacia la estación equivocada sin cambios por delante. ¿Qué conviene?', ['Darlo por perdido y mirar el resto', 'Buscar cómo arreglarlo', 'Detenerme a pensar en qué fallé'], 0, 'Lo que ya no puedes cambiar es costo hundido. El fallo se revisa al terminar.'],
  ['Hay cinco trenes en movimiento. ¿Cuál atiendes primero?', ['El que antes llega a un cambio mal puesto', 'El que salió primero', 'El más cercano a su estación'], 0, 'La urgencia la marca la próxima decisión, no la antigüedad ni la distancia al final.'],
]

const MAKE: Record<string, (rnd: Rnd) => Drill | null> = {
  destino: (rnd) => {
    const t = makeTree(span(rnd, 3, 5), { rnd })
    const set = random(t, rnd)
    const s = arrives(t, set)
    const path = routeTo(t, s)
    return { kind: 'destino', q: 'Sin tocar nada, ¿a qué estación llega el tren?', fig: { tree: t, set }, options: t.stations.map((_, k) => L[k]), answer: s, why: `Sigue la línea continua desde la salida: pasa por ${path.length === 1 ? 'el cambio' : 'los cambios'} ${list(path.map((p) => p.label))} y termina en ${L[s]}.` }
  },
  cambia: (rnd) => {
    const t = makeTree(span(rnd, 4, 6), { rnd })
    const set = random(t, rnd)
    const s = int(rnd, t.stations.length)
    const path = routeTo(t, s)
    const bad = path.filter((p) => set[p.id] !== p.need).map((p) => p.label)
    if (!bad.length && rnd() < 0.8) return null
    const all = t.switches.map((id) => t.nodes[id].label!)
    const wrong = [path.map((p) => p.label), bad.slice(1), [...bad, pick(rnd, all)], [pick(rnd, all)], mix(rnd, all).slice(0, 2)].map((x) => name([...new Set(x)]))
    return { kind: 'cambia', q: `El tren va a la estación ${L[s]}. ¿Qué cambios tienes que mover?`, fig: { tree: t, set }, ...choice(rnd, name(bad), wrong), why: `Desde ${L[s]} hacia atrás pasa por ${list(path.map((p) => p.label))}. Mal puestos: ${name(bad)}. Los demás no importan para este tren.` }
  },
  cuantos: (rnd) => {
    const t = makeTree(span(rnd, 4, 6), { rnd })
    const s = int(rnd, t.stations.length)
    const n = routeTo(t, s)
    return { kind: 'cuantos', q: `¿Cuántos cambios pisa un tren camino de ${L[s]}?`, fig: { tree: t, set: random(t, rnd) }, options: [1, 2, 3, 4, 5].map(String), answer: n.length - 1, why: `Empieza en ${L[s]} y retrocede: ${list([...n].reverse().map((p) => p.label))}.` }
  },
  urgente: (rnd) => {
    const n = span(rnd, 3, 5)
    const near = mix(rnd, [1, 2, 3, 4, 5, 6, 7, 8]).slice(0, n)
    const fine = near.map(() => rnd() < 0.4)
    const bad = near.map((d, k) => ({ d, k })).filter((x) => !fine[x.k]).sort((a, b) => a.d - b.d)
    if (bad.length < 2 || !fine.some((f, k) => f && near[k] < bad[0].d)) return null
    return { kind: 'urgente', q: 'Todos van a la misma velocidad. ¿Qué tren atiendes primero?', fig: { head: ['Tren', 'Próximo cambio', 'Está puesto'], rows: near.map((d, k) => [`Tren ${k + 1}`, `a ${d} ${d === 1 ? 'casilla' : 'casillas'}`, fine[k] ? 'bien' : 'mal']) }, options: near.map((_, k) => `Tren ${k + 1}`), answer: bad[0].k, why: `Descarta los que ya tienen el cambio bien. Entre los demás, el ${bad[0].k + 1} llega antes: le quedan ${bad[0].d}.` }
  },
  ritmo: (rnd) => card('ritmo', rnd, FLOW),
  idea: (rnd) => {
    const p = pick(rnd, PACKS)
    const s = pick(rnd, p.stations)
    return { kind: 'idea', q: `«${pick(rnd, s.cases)}» ¿Qué concepto es?`, ...choice(rnd, s.label, p.stations.map((x) => x.label)), why: `${s.label}. ${s.clue}` }
  },
}
const demo = (n: number, seed: number) => { let x = seed; const rnd = () => ((x = (x * 1664525 + 1013904223) % 4294967296) / 4294967296); const tree = makeTree(n, { rnd }); return { tree, set: random(tree, rnd) } }
const net = demo(4, 7)

const school: School = {
  id: 'trenes', name: 'Guardagujas', word: 'VÍAS',
  lede: 'No se trata de ir rápido, sino de mirar en el orden correcto. VÍAS te enseña a leer la red, elegir el tren urgente y soltar los demás.',
  branches: [
    { letter: 'V', name: 'Ve la red', question: '¿Qué cambios llevan a cada estación?', ideas: [
      { id: 'atras', title: 'Lee desde la estación', rule: 'Del destino hacia la salida.', why: 'Hacia delante hay muchas ramas; hacia atrás, un solo camino. Es razonar hacia atrás, literalmente.', module: 'ruta' },
      { id: 'abierta', title: 'La línea continua manda', rule: 'El tren sigue lo que está abierto ahora.', why: 'No va adonde quiere: va adonde lo mandan los cambios en el momento en que los pisa.', module: 'red' },
      { id: 'antes', title: 'Mira la red antes de empezar', rule: 'Estación y su último cambio, en pareja.', why: 'Si ya sabes qué cambio decide cada estación, durante el juego solo reconoces, no buscas.', module: 'ruta' },
    ] },
    { letter: 'Í', name: 'Identifica', question: '¿Qué tren decide antes?', ideas: [
      { id: 'urgente', title: 'El más cercano a un error', rule: 'Atiende el cambio mal puesto que se pisa antes.', why: 'La urgencia depende de la próxima decisión, no de qué tren salió primero.', module: 'urgencia' },
      { id: 'bien', title: 'Si está bien, no lo mires', rule: 'Ruta lista: siguiente tren.', why: 'La atención es limitada. Gastarla en lo que ya está resuelto es perderla.', module: 'urgencia' },
      { id: 'senal', title: 'Reconoce la señal, no la palabra', rule: '¿Qué hace que este caso sea ese concepto?', why: 'En el modo Ideas los casos cambian y la señal se repite. Aprende la señal.', module: 'ideas' },
    ] },
    { letter: 'A', name: 'Ajusta', question: '¿Qué cambio muevo, y cuándo?', ideas: [
      { id: 'solo', title: 'Solo los de su ruta', rule: 'Los demás cambios no le afectan.', why: 'Mover de más crea errores para otros trenes.', module: 'ajustar' },
      { id: 'despues', title: 'Primero pasa uno, luego muevo', rule: 'Cambio compartido: espera a que pise.', why: 'Moverlo antes desvía al primero.', module: 'compartidos' },
      { id: 'pronto', title: 'No esperes al último instante', rule: 'En cuanto el cambio queda libre, déjalo listo.', why: 'El margen que ganas ahora lo gastarás cuando lleguen tres a la vez.', module: 'compartidos' },
    ] },
    { letter: 'S', name: 'Suelta', question: '¿Qué puedo dejar de vigilar?', ideas: [
      { id: 'decidido', title: 'Pasó su último cambio', rule: 'Ya no depende de ti: olvídalo.', why: 'Liberar memoria es tan útil como tenerla.', module: 'soltar' },
      { id: 'perdido', title: 'Error hecho, error soltado', rule: 'Un fallo; no dos por mirarlo.', why: 'El tren perdido ya costó. Lamentarlo durante el juego cuesta el siguiente.', module: 'soltar' },
      { id: 'barrido', title: 'Vuelve a barrer', rule: 'Salida, trenes, cambios; y otra vez.', why: 'Un recorrido fijo de la mirada evita quedarte pegado a un solo tren.', module: 'soltar' },
    ] },
  ],
  decide: { title: 'El ciclo de la mirada', lede: 'Se repite toda la partida.', rungs: [
    { q: '¿Qué tren pisa antes un cambio mal puesto?', a: 'Ese es el tuyo.' },
    { q: '¿Qué cambio de su ruta falla?', a: 'Desde su estación hacia atrás.' },
    { q: '¿Queda otro tren por pasar antes?', a: 'Si es así, espera. Si no, muévelo.' },
    { q: 'Listo. ¿Quién sigue?', a: 'Suéltalo y vuelve a empezar.' },
  ] },
  modules: [
    { id: 'red', stage: 'Desde cero', title: 'Leer la red', goal: 'Saber adónde va un tren tal como están las vías.', drills: ['destino'], steps: [
      { text: 'Los trenes salen de un solo punto y avanzan sin parar. No puedes frenarlos: solo mover los cambios de vía.', fig: net },
      { text: 'Cada cambio, con número, abre una de sus dos ramas. La rama abierta es la línea continua; la cerrada, la de puntos.', fig: net },
      { text: 'Pon el dedo en la salida y sigue la línea continua. Donde termine, llega el tren.', fig: net },
      { text: 'Los cambios que no están en su camino no le afectan, aunque estén mal para otro.' },
    ] },
    { id: 'ruta', stage: 'Ve la red', title: 'De la estación hacia atrás', goal: 'Encontrar la ruta sin probar ramas.', drills: ['cuantos', 'destino'], steps: [
      { text: 'Desde la salida, cada cambio dobla las posibilidades. Desde la estación solo hay un camino de vuelta.', fig: net },
      { text: 'Empieza en la estación y retrocede. Apunta cada cambio que encuentres: esa es la ruta.', fig: net },
      { text: 'Antes de jugar, asocia cada estación con el último cambio que la decide.' },
      { text: 'Es la misma idea que usas en ajedrez o en un plan de trabajo: fija el final y retrocede.' },
    ] },
    { id: 'ajustar', stage: 'Ajusta', title: 'Qué cambios mover', goal: 'Mover los necesarios y ninguno más.', drills: ['cambia'], steps: [
      { text: 'Con la ruta clara, mira cada cambio y pregunta: ¿la rama abierta es la que necesito?', fig: net },
      { text: 'Mueve solo los que fallan. Tocar los demás no ayuda a este tren y puede perjudicar a otro.' },
      { text: 'Si hay varios mal, empieza por el que el tren pisará antes. Los otros dan más tiempo.' },
    ] },
    { id: 'urgencia', stage: 'Identifica', title: 'El tren urgente', goal: 'Elegir bien entre varios.', drills: ['urgente'], steps: [
      { text: 'Con varios trenes, la pregunta no es cuál va a llegar, sino cuál va a equivocarse antes.' },
      { text: 'Primero descarta: los que tienen su próximo cambio bien puesto pueden esperar.' },
      { text: 'Entre los que quedan, el de menor distancia al cambio. Ese y solo ese.', fig: { head: ['Tren', 'Próximo cambio', 'Está puesto'], rows: [['Tren 1', 'a 1 casilla', 'bien'], ['Tren 2', 'a 3 casillas', 'mal'], ['Tren 3', 'a 6 casillas', 'mal']] } },
      { text: 'Aquí el 2, aunque el 1 esté más cerca. El 1 ya está resuelto.' },
    ] },
    { id: 'compartidos', stage: 'Ajusta', title: 'Cambios compartidos', goal: 'Mover en el momento justo.', drills: ['ritmo', 'urgente'], steps: [
      { text: 'Los cambios cercanos a la salida los pisan casi todos los trenes. Ahí se cometen más errores.' },
      { text: 'Si el siguiente tren necesita la otra rama, espera a que el primero pise el cambio. Un instante después, muévelo.' },
      { text: 'No dejes ese movimiento para el final. Hazlo en cuanto quede libre: compras margen para lo imprevisto.' },
    ] },
    { id: 'soltar', stage: 'Suelta', title: 'Soltar', goal: 'Usar la memoria solo en lo que aún depende de ti.', drills: ['ritmo'], steps: [
      { text: 'Un tren que pasó su último cambio está decidido, para bien o para mal. Bórralo de tu cabeza.' },
      { text: 'Si fallaste uno, el costo ya está pagado. El peligro es pagar otro por quedarte mirándolo.' },
      { text: 'Usa un barrido fijo: salida, trenes, cambios. Volver siempre al mismo recorrido evita la visión de túnel.' },
    ] },
    { id: 'ideas', stage: 'Identifica', title: 'Trenes con ideas', goal: 'Reconocer conceptos de los libros por su señal.', drills: ['idea'], steps: [
      { text: 'En el modo Ideas cada tren trae un caso y cada estación es un concepto. Clasificar exige entender, no solo ver un color.' },
      { text: 'Lee buscando la señal. «Te quitas opciones a propósito» es compromiso, sea quemar un puente o firmar un contrato.' },
      { text: 'Separa los parecidos por lo que los distingue. Amenaza no creíble: cumplirla dañaría a quien amenaza. Compromiso: ya no puede echarse atrás.' },
      { text: 'Recuperar un concepto de memoria ayuda a retenerlo más que releerlo. Por eso este modo también es repaso.' },
    ] },
    { id: 'todo', stage: 'Todo junto', title: 'VÍAS completo', goal: 'Pasar de una pregunta a otra sin perder el hilo.', drills: ['cambia', 'urgente', 'idea', 'destino', 'ritmo', 'cambia', 'idea', 'urgente'], steps: [
      { text: 'Ve la red, Identifica, Ajusta, Suelta. En el juego el ciclo dura uno o dos segundos.' },
      { text: 'Sube de nivel cuando falles por velocidad, no por confusión. Si te confundes de ruta, vuelve a la red.' },
    ] },
  ],
  note: 'Practicar atención dividida mejora sobre todo este tipo de tarea. Las reglas de prioridad son lógica del propio juego; no prometen mejorar tu atención en general.',
  after: 'Antes de cada nivel, dedica diez segundos a leer la red desde las estaciones. Luego juega con el ciclo de cuatro preguntas.',
  Figure: defineComponent({ props: ['fig', 'interactive'], setup: (p: { fig: { tree?: Tree } }) => () => h((p.fig.tree ? TreeFig : TableFig) as never, { fig: p.fig } as never) }),
  make: (kind, rnd) => MAKE[kind](rnd),
}
export default school

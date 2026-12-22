import type { Drill, Rnd, School } from '@/modules/school/types'
import { card, int, list, mix, numbers, pick, span, type Card } from '@/modules/school/kit'
import { connected, fromName, neighbors, toName, type HexColor, type HexState } from '../rules'
import Figure from './Figure.vue'
import { double, instant } from './coach'
import { BRIDGES, midgame, missing, other, shared, winners } from './logic'

const NAME = ['', 'Rojo', 'Azul']
const SIDES = ['', 'arriba y abajo', 'izquierda y derecha']
/** Tablero dibujado con filas de texto: r, a y punto. */
const board = (rows: string[], turn: HexColor = 1): HexState => ({ n: rows.length, cells: rows.join('').split('').map((c) => (c === 'r' ? 1 : c === 'a' ? 2 : 0)), turn })
const names = (xs: number[], n: number) => list(xs.map((i) => toName(i, n)))

/** Mitad de partida exacta: hay jugadas que ganan y otras que pierden. */
function exact(kind: string, q: string, rnd: Rnd, ok: (s: HexState, w: number[]) => boolean): Drill | null {
  for (let k = 0; k < 60; k++) {
    const s = midgame(5, span(rnd, 7, 10), rnd)
    if (!s || instant(s, s.turn).length) continue
    const w = winners(s)
    const free = s.cells.filter((v) => !v).length
    if (!w.length || w.length > free / 2 || !ok(s, w)) continue
    return { kind, q: `Juegas con ${NAME[s.turn]} (${SIDES[s.turn]}). ${q}`, fig: { state: s }, judge: (m: string) => {
      const good = w.includes(fromName(m, s.n))
      return { good, text: good ? `${m} gana contra cualquier defensa.${w.length > 1 ? ` También servían ${names(w.filter((i) => i !== fromName(m, s.n)), s.n)}.` : ' Era la única.'}` : `Con ${m} el rival tiene respuesta. Ganaba ${names(w, s.n)}: comprobado con todas las continuaciones.` }
    } }
  }
  return null
}

const IDEAS: Card[] = [
  ['El tablero se llenó por completo. ¿Puede haber empate?', ['No, exactamente uno conectó', 'Sí, si nadie llegó', 'Sí, si conectaron los dos'], 0, 'La única manera de cortar del todo al rival es construir tu propia cadena. Siempre gana uno y solo uno.'],
  ['Sin regla de intercambio, ¿quién tiene una estrategia ganadora desde el tablero vacío?', ['El primero en jugar', 'El segundo', 'Depende del tamaño'], 0, 'Si la tuviera el segundo, el primero podría jugar una piedra cualquiera y copiarla. Una piedra de más nunca estorba.'],
  ['Sabemos que el primero puede ganar en cualquier tamaño. ¿Sabemos cómo?', ['Solo en tableros pequeños', 'Sí, en todos', 'No, en ninguno'], 0, 'El argumento prueba que existe, pero no la construye. Con computadoras se han resuelto por completo tableros pequeños.'],
  ['El rival pisa una de las dos casillas de tu puente. ¿Qué haces casi siempre?', ['Juego la otra', 'Lo ignoro', 'Empiezo por otro lado'], 0, 'La otra casilla mantiene la unión. Solo se ignora si tienes algo más urgente, como ganar.'],
  ['Quieres frenar una cadena que avanza hacia su borde. ¿Dónde bloqueas mejor en general?', ['A cierta distancia, delante', 'Pegado a su última piedra', 'Detrás de ella'], 0, 'Pegado, te rodea con un paso. Con distancia tienes tiempo de responder por el lado que elija.'],
  ['¿Qué diferencia hay entre atacar y defender en Hex?', ['Ninguna: cortar al rival es conectar tú', 'Atacar gasta más piedras', 'Defender solo sirve al segundo'], 0, 'Como solo uno puede conectar, impedir su conexión equivale a lograr la tuya.'],
  ['Una piedra en el centro suele valer más que una en una esquina. ¿Por qué?', ['Sirve para más caminos', 'Tiene más puntos', 'No se puede tapar'], 0, 'Desde el centro quedan opciones hacia ambos lados. En la esquina casi todos los caminos ya están fuera de alcance.'],
]

const MAKE: Record<string, (rnd: Rnd) => Drill | null> = {
  quien: (rnd) => {
    const n = pick(rnd, [4, 5])
    const cells = mix(rnd, Array.from({ length: n * n }, (_, i) => 1 + (i % 2)))
    const w = connected(cells, n, 1) ? 1 : 2
    return { kind: 'quien', q: 'El tablero está lleno. ¿Quién conectó sus lados?', fig: { state: { n, cells, turn: 1 } }, options: ['Rojo (arriba–abajo)', 'Azul (izquierda–derecha)'], answer: w - 1, why: `Hay una cadena de piedras ${w === 1 ? 'rojas de arriba a abajo' : 'azules de izquierda a derecha'}. Por eso la otra es imposible.` }
  },
  vecinas: (rnd) => {
    const n = 5
    const i = int(rnd, 25)
    const v = neighbors(i, n)
    return { kind: 'vecinas', q: `¿Cuántas casillas tocan a ${toName(i, n)}?`, fig: { state: { n, cells: Array(25).fill(0), turn: 1 }, mark: i }, ...numbers(rnd, v.length, 1, 1, 7), why: `Toca ${names(v, n)}. En el interior son 6; en los bordes, 4; en las esquinas, 2 o 3.` }
  },
  faltan: (rnd) => {
    const s = midgame(5, span(rnd, 11, 18), rnd)
    if (!s) return null
    const c = pick(rnd, [1, 2] as HexColor[])
    const d = missing(s.cells, 5, c)
    if (d < 1 || d === Infinity) return null
    return { kind: 'faltan', q: `Si solo jugara ${NAME[c]}, ¿cuántas piedras le faltan como mínimo para unir ${SIDES[c]}?`, fig: { state: s }, ...numbers(rnd, d, 1, 1), why: `El camino más corto aprovecha las piedras ya puestas y añade ${d}. Se cuentan solo las casillas vacías del camino.` }
  },
  conecta: (rnd) => {
    const s = midgame(5, span(rnd, 6, 12), rnd)
    const w = s && instant(s, s.turn)
    if (!s || !w?.length || w.length > 2) return null
    return { kind: 'conecta', q: `Juegas con ${NAME[s.turn]} (${SIDES[s.turn]}). Conecta en una jugada.`, fig: { state: s }, judge: (m) => { const good = w.includes(fromName(m, 5)); return { good, text: good ? 'Tus dos lados quedaron unidos.' : `Aún hay un hueco. Se cerraba en ${names(w, 5)}.` } } }
  },
  tapa: (rnd) => {
    const s = midgame(5, span(rnd, 7, 13), rnd)
    if (!s || instant(s, s.turn).length) return null
    const t = instant(s, other(s.turn))
    if (t.length !== 1) return null
    return { kind: 'tapa', q: `Juegas con ${NAME[s.turn]}. El rival amenaza con conectar ya: impídelo.`, fig: { state: s }, judge: (m) => { const good = fromName(m, 5) === t[0]; return { good, text: good ? 'Era la única casilla que lo frenaba.' : `${NAME[other(s.turn)]} conecta en ${toName(t[0], 5)} y se acabó.` } } }
  },
  pisado: (rnd) => {
    const n = 6
    const [dr, dc] = pick(rnd, BRIDGES)
    const [r, c] = [int(rnd, n), int(rnd, n)]
    if (r + dr < 0 || c + dc < 0 || r + dr >= n || c + dc >= n) return null
    const me = pick(rnd, [1, 2] as HexColor[])
    const cells = Array(n * n).fill(0)
    const [a, b] = [r * n + c, (r + dr) * n + c + dc]
    const [x, y] = mix(rnd, shared(a, b, n))
    cells[a] = cells[b] = me
    cells[x] = other(me)
    return { kind: 'pisado', q: `Juegas con ${NAME[me]}. El rival pisó tu puente. Mantén unidas las dos piedras.`, fig: { state: { n, cells, turn: me }, mark: x }, judge: (m) => { const good = fromName(m, n) === y; return { good, text: good ? 'Dos casillas, un solo corte posible: siempre te queda la otra.' : `Las une ${toName(y, n)}, la otra casilla que toca a las dos.` } } }
  },
  puente: (rnd) => {
    const n = 7
    const me = pick(rnd, [1, 2] as HexColor[])
    const [r, c] = me === 1 ? [span(rnd, 0, 4), span(rnd, 1, 6)] : [span(rnd, 1, 6), span(rnd, 0, 4)]
    const cells = Array(n * n).fill(0)
    cells[r * n + c] = me
    const goal = me === 1 ? (r + 2) * n + c - 1 : (r - 1) * n + c + 2
    return { kind: 'puente', q: `Juegas con ${NAME[me]}. Haz el puente que más avanza hacia ${me === 1 ? 'abajo' : 'la derecha'}.`, fig: { state: { n, cells, turn: me }, mark: r * n + c }, judge: (m) => {
      const i = fromName(m, n)
      const near = neighbors(r * n + c, n).includes(i)
      return { good: i === goal, text: i === goal ? 'Dos pasos de avance con una sola piedra, y no se puede cortar en una jugada.' : `${near ? 'Esa toca a tu piedra: segura, pero avanza la mitad. ' : ''}El puente llega a ${toName(goal, n)}: comparten ${names(shared(r * n + c, goal, n), n)}, ambas libres.` }
    } }
  },
  borde: (rnd) => {
    const n = 6
    const c = span(rnd, 1, n - 1)
    const cells = Array(n * n).fill(0)
    const stone = (n - 2) * n + c
    cells[stone] = 1
    const below = [(n - 1) * n + c, (n - 1) * n + c - 1]
    const safe = rnd() < 0.5
    if (!safe) cells[pick(rnd, below)] = 2
    for (const i of mix(rnd, cells.flatMap((v, i) => (v || below.includes(i) || i >= (n - 1) * n ? [] : [i]))).slice(0, 5)) cells[i] = 2
    return { kind: 'borde', q: 'La piedra roja está en la penúltima fila y juega Azul. ¿Llegará Rojo al borde de abajo pase lo que pase?', fig: { state: { n, cells, turn: 2 }, mark: stone }, options: ['Sí, ya está conectada', 'No, se puede cortar'], answer: safe ? 0 : 1, why: safe ? `Debajo están libres ${names(below, n)}. Azul tapa una y Rojo usa la otra: es un puente con el borde.` : `De ${names(below, n)} ya hay una ocupada. Azul tapa la otra.` }
  },
  doble: (rnd) => {
    const s = midgame(5, span(rnd, 12, 19), rnd)
    if (!s || instant(s, s.turn).length || instant(s, other(s.turn)).length) return null
    const d = double(s, s.turn).map((x) => x.i)
    if (!d.length || d.length > 4) return null
    return { kind: 'doble', q: `Juegas con ${NAME[s.turn]} (${SIDES[s.turn]}). Busca una casilla que acorte tu camino y alargue el del rival.`, fig: { state: s }, judge: (m) => { const good = d.includes(fromName(m, 5)); return { good, text: good ? 'A ti te falta una menos y a él le falta al menos una más.' : `${m} no hace las dos cosas. Sí las ${d.length > 1 ? 'hacen' : 'hace'} ${names(d, 5)}.` } } }
  },
  gana: (rnd) => exact('gana', 'Encuentra una jugada que gane aunque el rival responda perfecto.', rnd, () => true),
  unica: (rnd) => exact('unica', 'Solo una jugada gana. ¿Cuál?', rnd, (_, w) => w.length === 1),
  criterio: (rnd) => card('criterio', rnd, IDEAS),
}

const school: School = {
  id: 'hex', name: 'Hex', word: 'LAZOS',
  lede: 'Las reglas se aprenden en un minuto. Lo difícil es ver caminos que todavía no existen. LAZOS te da cinco cosas que mirar antes de poner cada piedra.',
  branches: [
    { letter: 'L', name: 'Lados', question: '¿A quién le falta menos para unir sus lados?', ideas: [
      { id: 'faltan', title: 'Cuenta lo que falta', rule: 'Casillas vacías de tu camino más corto.', why: 'Es la medida más simple de quién va por delante. Compárala con la del rival antes de decidir si atacas o bloqueas.', module: 'camino' },
      { id: 'cadena', title: 'Solo cuenta la cadena', rule: 'Una piedra fuera del camino no suma.', why: 'No se gana por cantidad de piedras. Las que no ayudan a unir tus lados están de adorno.', module: 'camino' },
      { id: 'sinempate', title: 'Nunca hay empate', rule: 'Uno conecta, siempre y solo uno.', why: 'La única forma de cortar por completo al rival es tender tu propia cadena.', module: 'tablero' },
    ] },
    { letter: 'A', name: 'Amenazas', question: '¿Qué tengo que contestar ya?', ideas: [
      { id: 'gana1', title: '¿Gano ahora?', rule: 'Antes de nada, busca tu última piedra.', why: 'Es fácil defender por costumbre cuando ya se podía ganar.', module: 'urgente' },
      { id: 'tapar', title: '¿Pierdo ahora?', rule: 'Si él conecta en una, solo existe esa casilla.', why: 'Ninguna otra jugada importa cuando la partida se acaba en la siguiente.', module: 'urgente' },
      { id: 'pisado', title: 'Puente pisado, puente cerrado', rule: 'Te pisan una, juegas la otra.', why: 'La respuesta es automática mientras el puente forme parte de tu camino. No gastes tiempo en ella.', module: 'puentes' },
    ] },
    { letter: 'Z', name: 'Zona', question: '¿Desde dónde llego a más sitios?', ideas: [
      { id: 'centro', title: 'El centro llega a todo', rule: 'Al principio, cerca del medio.', why: 'Una piedra central sirve para muchos caminos. En una esquina, para casi ninguno.', module: 'inicio' },
      { id: 'puente', title: 'Avanza con puentes', rule: 'Dos pasos por piedra, sin corte posible.', why: 'Dos piedras en puente comparten dos casillas libres. El rival solo puede tapar una por turno.', module: 'puentes' },
      { id: 'borde', title: 'El borde ayuda', rule: 'Penúltima fila con dos libres debajo: ya llegaste.', why: 'El borde funciona como una fila de piedras tuyas. Con él también se forman puentes.', module: 'bordes' },
    ] },
    { letter: 'O', name: 'Obstruye', question: '¿Cómo alargo el camino del rival?', ideas: [
      { id: 'distancia', title: 'Bloquea con distancia', rule: 'Delante y separado, no pegado.', why: 'Pegado, te rodea en un paso. Separado, puedes reaccionar por el lado que elija.', module: 'bloqueo' },
      { id: 'igual', title: 'Defender es atacar', rule: 'Cortar del todo es conectar.', why: 'Las dos metas son la misma vista desde lados opuestos. Una buena defensa va dejando tu cadena hecha.', module: 'bloqueo' },
      { id: 'primero', title: 'La ventaja de salir', rule: 'Una piedra de más nunca estorba.', why: 'De ahí sale la prueba de que el primero tiene una estrategia ganadora, aunque no diga cuál. Por eso a menudo se juega con regla de intercambio.', module: 'inicio' },
    ] },
    { letter: 'S', name: 'Suma usos', question: '¿Hay una piedra que haga dos cosas?', ideas: [
      { id: 'dos', title: 'Dos usos por piedra', rule: 'Acorta lo mío y alarga lo suyo.', why: 'Como los turnos se alternan, una piedra que hace dos trabajos equivale a jugar dos veces.', module: 'doble' },
      { id: 'dosamenazas', title: 'Dos amenazas a la vez', rule: 'Una respuesta no tapa dos huecos.', why: 'Si puedes ganar por dos sitios independientes, el rival solo cubre uno. El puente es el caso más pequeño.', module: 'doble' },
      { id: 'calcula', title: 'Al final, calcula', rule: 'Pocas casillas: prueba cada respuesta.', why: 'Con ocho o diez casillas libres ya no hace falta intuición. Puedes recorrer las respuestas importantes.', module: 'final' },
    ] },
  ],
  decide: { title: 'Y para decidir', lede: 'Baja y detente en la primera que se cumpla.', rungs: [
    { q: '¿Conecto ya?', a: 'Juega esa casilla.' },
    { q: '¿Conecta él en la siguiente?', a: 'Tápala.' },
    { q: '¿Me pisaron un puente que necesito?', a: 'Juega la otra casilla.' },
    { q: '¿Hay una piedra con dos usos?', a: 'Acorta tu camino y alarga el suyo.' },
    { q: '¿Quién va por delante?', a: 'Si eres tú, avanza con puentes. Si es él, bloquea a distancia.' },
  ] },
  modules: [
    { id: 'tablero', stage: 'Desde cero', title: 'El tablero y la meta', goal: 'Ver quién conectó y qué casillas se tocan.', drills: ['quien', 'vecinas'], steps: [
      { text: 'Dos jugadores ponen una piedra por turno en cualquier casilla libre. Las piedras no se mueven ni se quitan.', fig: { state: board(['.....', '..r..', '..a..', '.....', '.....']) } },
      { text: 'Rojo quiere una cadena que una arriba con abajo. Azul, izquierda con derecha. Gana el primero que lo logra.', fig: { state: board(['..r..', '..r..', '.ra..', '.r.a.', '.r..a']) } },
      { text: 'Cada casilla interior toca otras seis. Dos piedras forman cadena si sus casillas comparten un lado.', fig: { state: board(['.....', '.....', '..r..', '.....', '.....']), mark: 12 } },
      { text: 'Cada casilla se nombra con letra de columna y número de fila. La marcada es c3.', fig: { state: board(['.....', '.....', '..r..', '.....', '.....']), mark: 12 } },
      { text: 'Hex no puede acabar en empate. Si llenas el tablero, siempre hay una cadena completa, y solo una.' },
    ] },
    { id: 'camino', stage: 'Lados', title: 'El camino más corto', goal: 'Contar cuántas piedras le faltan a cada uno.', drills: ['faltan'], steps: [
      { text: 'Imagina que el rival no juega más. ¿Cuántas piedras necesitas para unir tus lados? Ese número es lo que te falta.', fig: { state: board(['.....', '..r..', '.....', '.....', '.....']) } },
      { text: 'Aquí a Rojo le faltan 4: una arriba y tres hacia abajo.', fig: { state: board(['.....', '..r..', '.....', '.....', '.....']) } },
      { text: 'Las piedras rivales obligan a rodear. A veces el camino corto pasa por otro lado del tablero: compara más de uno.', fig: { state: board(['..r..', '..r..', '..a..', '.....', '.....']) } },
      { text: 'Cuenta lo tuyo y lo suyo. Quien tiene menos por poner va por delante, y si además le toca, más todavía.' },
      { text: 'Es una aproximación: ignora que el rival responde. Sirve para orientarte, no para demostrar que ganas.' },
    ] },
    { id: 'urgente', stage: 'Amenazas', title: 'Lo urgente', goal: 'No pasar por alto una victoria ni una derrota inmediata.', drills: ['conecta', 'tapa'], steps: [
      { text: 'Al empezar tu turno, dos preguntas en este orden: ¿conecto con una piedra?, ¿conecta él con una piedra?' },
      { text: 'A Rojo le basta una piedra más, en b3 o en c3. Todo lo demás es ruido.', fig: { state: board(['..r..', '..ra.', '.....', '.ra..', '.r..a']) } },
      { text: 'Si amenaza él, tu respuesta está decidida. Y si amenaza por dos sitios que no se cortan con la misma piedra, el error fue anterior.' },
      { text: 'Por eso conviene mirar un paso antes: ¿qué jugada suya crearía dos amenazas?' },
    ] },
    { id: 'puentes', stage: 'Zona', title: 'El puente', goal: 'Avanzar el doble sin que te corten.', drills: ['puente', 'pisado'], steps: [
      { text: 'Estas dos piedras no se tocan, pero comparten dos casillas vacías. Eso es un puente.', fig: { state: board(['.....', '...r.', '.....', '..r..', '.....']) } },
      { text: 'Si el rival ocupa una, tú ocupas la otra. Siempre quedan unidas. Es la amenaza doble más pequeña.', fig: { state: board(['.....', '...r.', '...a.', '..r..', '.....']) } },
      { text: 'Hay seis direcciones de puente. Para Rojo, la que más avanza hacia abajo es dos filas abajo y una columna a la izquierda.', fig: { state: board(['.....', '...r.', '.....', '..r..', '.....']) } },
      { text: 'Para Azul, hacia la derecha: una fila arriba y dos columnas más allá.', fig: { state: board(['.....', '...a.', '.a...', '.....', '.....'], 2) } },
      { text: 'Cuidado con dos puentes que comparten una casilla: una sola piedra rival los amenaza a los dos.' },
    ] },
    { id: 'bordes', stage: 'Zona', title: 'Llegar al borde', goal: 'Saber cuándo una piedra ya está conectada al lado.', drills: ['borde'], steps: [
      { text: 'El borde cuenta como tuyo entero. Una piedra en la última fila ya lo toca.', fig: { state: board(['.....', '.....', '.....', '.....', '..r..']) } },
      { text: 'En la penúltima fila, si las dos casillas de debajo están libres, también está conectada: es un puente con el borde.', fig: { state: board(['.....', '.....', '.....', '..r..', '.....']) } },
      { text: 'Si una de esas dos ya está ocupada por el rival y le toca, te corta.', fig: { state: board(['.....', '.....', '.....', '..r..', '..a..']) } },
      { text: 'Desde filas más altas también se puede llegar seguro, pero hace falta cada vez más espacio libre alrededor. Si dudas, calcula.' },
    ] },
    { id: 'bloqueo', stage: 'Obstruye', title: 'Bloquear bien', goal: 'Frenar sin que te rodeen.', drills: ['criterio', 'tapa'], steps: [
      { text: 'La tentación es poner la piedra pegada delante. Casi nunca frena: el rival da un paso al lado y sigue.', fig: { state: board(['..r..', '..r..', '..a..', '.....', '.....'], 1) } },
      { text: 'Más lejos, la piedra cubre varias rutas y te deja tiempo de responder cuando él muestre por dónde va.', fig: { state: board(['..r..', '.....', '.....', '..a..', '.....'], 1) } },
      { text: 'No hay un bloqueo que sirva siempre. Prueba mentalmente sus dos rodeos, izquierda y derecha, y mira si tienes respuesta en ambos.' },
      { text: 'Y elige el bloqueo que además te conecta. Cortarlo del todo es exactamente ganar tú.' },
    ] },
    { id: 'inicio', stage: 'Zona', title: 'Empezar la partida', goal: 'Entender la ventaja del primero y el valor del centro.', drills: ['criterio', 'faltan'], steps: [
      { text: 'Al principio no hay nada que calcular. Busca piedras que sirvan para muchos caminos: la zona central.', fig: { state: board(['.......', '.......', '.......', '...r...', '.......', '.......', '.......']) } },
      { text: 'El primero tiene ventaja demostrada. Si el segundo tuviera una estrategia ganadora, el primero podría robársela: juega cualquier cosa y actúa como si fuera segundo.' },
      { text: 'La prueba funciona porque una piedra tuya de más nunca perjudica. Pero no dice qué jugar: sabemos que existe, no cuál es.' },
      { text: 'Para equilibrar, se suele usar el intercambio: tras la primera piedra, el segundo puede quedarse con ella. Aquí no se usa, así que con Azul empiezas por detrás.' },
    ] },
    { id: 'doble', stage: 'Suma usos', title: 'Una piedra, dos usos', goal: 'Encontrar jugadas que atacan y defienden.', drills: ['doble'], steps: [
      { text: 'Tu mejor casilla suele ser también la mejor del rival. Ocuparla te ayuda y le estorba.' },
      { text: 'Traza los dos caminos más cortos, el tuyo y el suyo. Se cruzan en alguna parte: empieza mirando ahí.', fig: { state: board(['.....', '..r..', 'a....', '.....', '.....']) } },
      { text: 'Lo mismo con las amenazas: una piedra que crea dos a la vez no se puede contestar con una sola.' },
      { text: 'Si no encuentras nada con dos usos, decide por la cuenta: por delante, avanza; por detrás, bloquea.' },
    ] },
    { id: 'final', stage: 'Suma usos', title: 'Calcular el final', goal: 'Ganar posiciones ya ganadas.', drills: ['gana', 'unica'], steps: [
      { text: 'Con pocas casillas libres, deja la intuición. Elige una candidata y busca la respuesta que más te duele.' },
      { text: 'Si encuentras una respuesta que te frena, descarta la candidata. Si ninguna lo hace, juégala.' },
      { text: 'Ahorra trabajo: las casillas que no están en el camino de nadie se pueden ignorar.' },
      { text: 'Estos ejercicios se resolvieron recorriendo todas las continuaciones. Si te dice que pierde, es que existe una defensa.' },
    ] },
    { id: 'todo', stage: 'Todo junto', title: 'LAZOS completo', goal: 'Usar las cinco miradas sin ayuda.', drills: ['gana', 'doble', 'tapa', 'borde', 'unica', 'faltan', 'pisado', 'criterio'], steps: [
      { text: 'Lados, Amenazas, Zona, Obstruye, Suma usos. Las dos primeras son rápidas; en la partida deberían salir solas.' },
      { text: 'Sube de tamaño poco a poco. En un tablero mayor hay más sitio para rodear y los puentes pesan más.' },
      { text: 'Después de perder, busca la piedra en la que el rival pasó a necesitar menos que tú. Ahí se decidió.' },
    ] },
  ],
  note: 'Las posiciones de «calcular el final» se resuelven por completo. Los consejos de apertura y bloqueo son criterio general de juego, no demostraciones.',
  after: 'Con el entrenador activado verás cuánto le falta a cada uno y qué amenazas hay. Mide caminos, pero no calcula respuestas: eso te toca a ti.',
  Figure,
  make: (kind, rnd) => MAKE[kind](rnd),
}
export default school

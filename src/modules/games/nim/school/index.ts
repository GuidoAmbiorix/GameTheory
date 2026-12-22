import type { Drill, Rnd, School } from '@/modules/school/types'
import { card, choice, int, list, mix, numbers, pick, span, type Card } from '@/modules/school/kit'
import { HEAP_NAMES, apply, initial, nimSum, winningMove, type NimMove } from '../rules'
import Figure from './Figure.vue'
import { powers, split } from './coach'

const heaps = (rnd: Rnd, n: number, max: number) => Array.from({ length: n }, () => span(rnd, 1, max))
const until = (rnd: Rnd, n: number, max: number, ok: (h: number[]) => boolean) => { for (;;) { const h = heaps(rnd, n, max); if (ok(h)) return h } }
const after = (h: number[], m: NimMove) => apply(initial(h), m).heaps
const show = (h: number[], m: NimMove) => `${HEAP_NAMES[m.heap]} de ${h[m.heap]} a ${h[m.heap] - m.take}`
/** En la versión inversa pierde quien quita la última. ¿Gana quien mueve? */
export const misereWin = (h: number[]) => (h.every((x) => x <= 1) ? h.filter(Boolean).length % 2 === 0 : nimSum(h) !== 0)

const adjust = (kind: string, q: string, h: number[]): Drill => ({
  kind, q, fig: { heaps: h },
  judge: (m: NimMove) => {
    const best = winningMove(initial(h))!
    const left = nimSum(after(h, m))
    return left === 0
      ? { good: true, text: `${show(h, m)}: ya no sobra nada. Haga lo que haga el rival, algo quedará suelto y tú podrás volver a emparejar.` }
      : { good: false, text: `Con ${show(h, m)} todavía sobra ${split(left)}, y el rival puede emparejar. Funcionaba ${show(h, best)}.` }
  },
})

const IDEAS: Card[] = [
  ['Te toca y la suma nim es 0. ¿Qué haces?', ['Quitar poco y alargar la partida', 'Quitar el montón más grande', 'Da igual: ya ganaste'], 0, 'Estás en posición perdedora. Cuantos más turnos queden, más oportunidades tiene el rival de fallar.'],
  ['La suma nim es 5. ¿Qué montón puede tener la jugada ganadora?', ['Uno que contenga un grupo de 4', 'Cualquiera', 'Solo el más grande'], 0, '5 = 4 + 1. El grupo suelto más grande es 4: hay que tocar un montón que lo tenga.'],
  ['¿Por qué quien deja la suma en 0 puede volver a hacerlo siempre?', ['Porque cualquier jugada rompe algún par y siempre se puede rehacer', 'Porque el rival tiene menos fichas', 'Por suerte'], 0, 'Tocar un solo montón cambia al menos una columna. Desde una suma distinta de 0 siempre hay una jugada que la devuelve a 0.'],
  ['¿Cuándo está decidida una partida de Nim entre dos jugadores perfectos?', ['Antes del primer movimiento', 'Cuando quedan dos montones', 'En la última jugada'], 0, 'No hay azar ni información oculta: los montones iniciales y quién empieza ya determinan el ganador.'],
  ['Hay tres montones y dos son iguales. ¿Cuál es la jugada ganadora?', ['Quitar entero el montón distinto', 'Igualar los tres', 'Quitar uno de los iguales'], 0, 'Los dos iguales se cancelan. Sin el tercero, quedas con el espejo a tu favor.'],
]

const MAKE: Record<string, (rnd: Rnd) => Drill | null> = {
  legales: (rnd) => {
    const h = heaps(rnd, span(rnd, 2, 3), 5)
    const n = h.reduce((a, b) => a + b, 0)
    return { kind: 'legales', q: '¿Cuántas jugadas distintas tienes en este turno?', fig: { heaps: h }, ...numbers(rnd, n, 1, 1), why: `En cada montón puedes quitar desde 1 hasta todas: ${h.join(' + ')} = ${n}.` }
  },
  remate: (rnd) => {
    const h = [0, 0, 0]
    h[int(rnd, 3)] = span(rnd, 2, 9)
    return { kind: 'remate', q: 'Queda un solo montón. Gana ahora.', fig: { heaps: h }, judge: (m) => (after(h, m).every((x) => !x) ? { good: true, text: 'Te llevaste la última ficha: ganaste.' } : { good: false, text: 'Dejaste fichas y el rival se las lleva todas. Con un solo montón, quítalo entero.' }) }
  },
  espejo: (rnd) => {
    const h = until(rnd, 2, 9, ([a, b]) => a !== b)
    return { kind: 'espejo', q: 'Dos montones. Encuentra la jugada que gana.', fig: { heaps: h }, judge: (m) => { const [a, b] = after(h, m); return a === b ? { good: true, text: `Quedan ${a} y ${b}. Copia desde ahora cada jugada del rival en el otro montón.` } : { good: false, text: `Quedan ${a} y ${b}. El rival los iguala y el espejo pasa a ser suyo. Había que dejar ${Math.min(...h)} y ${Math.min(...h)}.` } } }
  },
  pn: (rnd) => {
    const win = rnd() < 0.5
    const h = until(rnd, span(rnd, 2, 3), 4, (x) => (nimSum(x) !== 0) === win)
    const m = winningMove(initial(h))
    return { kind: 'pn', q: 'Te toca a ti y ambos juegan perfecto. ¿Ganas?', fig: { heaps: h }, options: ['Sí, tengo jugada ganadora', 'No, gana el otro'], answer: win ? 0 : 1, why: m ? `${show(h, m)} deja al rival en una posición perdedora.` : 'Todas tus jugadas dejan al rival una posición ganadora.' }
  },
  potencias: (rnd) => {
    const n = pick(rnd, [3, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15])
    const wrong = [n - 1, n + 1, n ^ 2, n ^ 4, n ^ 1, n ^ 8].filter((x) => x > 0 && x < 16 && x !== n).map(split)
    return { kind: 'potencias', q: `Separa ${n} en grupos de 8, 4, 2 y 1 sin repetir.`, ...choice(rnd, split(n), wrong), why: `Toma siempre el grupo más grande que quepa: ${n} = ${split(n)}.` }
  },
  columna: (rnd) => {
    const h = heaps(rnd, span(rnd, 3, 4), 7)
    const p = pick(rnd, [4, 2, 1])
    const c = h.filter((x) => x & p).length
    if (!c) return null
    return { kind: 'columna', q: `Separa cada montón. ¿Cuántos grupos de ${p} hay, y se cancelan?`, fig: { heaps: h }, ...choice(rnd, `${c}, ${c % 2 ? 'sobra uno' : 'se cancelan'}`, [c - 1, c + 1, c + 2].filter((x) => x >= 0).map((x) => `${x}, ${x % 2 ? 'sobra uno' : 'se cancelan'}`)), why: `${list(h.map((x) => `${x} = ${split(x)}`))}. Grupos de ${p}: ${c}.` }
  },
  suma: (rnd) => {
    const h = heaps(rnd, 3, pick(rnd, [5, 7, 9]))
    const x = nimSum(h)
    return { kind: 'suma', q: '¿Qué suma nim tienen estos montones?', fig: { heaps: h }, ...choice(rnd, String(x), [x ^ 1, x ^ 2, x ^ 4, h[0] + h[1] + h[2], x + 1].map(String)), why: `${list(h.map((v) => `${v} = ${split(v)}`))}. Cancelando pares ${x ? `queda ${split(x)}${powers(x).length > 1 ? ` = ${x}` : ''}` : 'no queda nada: 0'}.` }
  },
  ajusta: (rnd) => adjust('ajusta', 'Deja todo emparejado.', until(rnd, 3, pick(rnd, [5, 7, 9]), (x) => nimSum(x) !== 0)),
  cuatro: (rnd) => adjust('cuatro', 'Cuatro montones. Encuentra la jugada ganadora.', until(rnd, 4, 9, (x) => nimSum(x) !== 0)),
  cual: (rnd) => {
    const h = until(rnd, 3, 9, (x) => { const s = nimSum(x); return s !== 0 && x.filter((v) => (v ^ s) < v).length === 1 && new Set(x).size === 3 })
    const m = winningMove(initial(h))!
    const x = nimSum(h)
    return { kind: 'cual', q: '¿En qué montón está la única jugada ganadora?', fig: { heaps: h }, options: h.map((v, k) => `${HEAP_NAMES[k]} (${v})`), answer: m.heap, why: `Sobra ${split(x)}. Solo ${HEAP_NAMES[m.heap]} contiene el grupo de ${powers(x)[0]}: debe pasar de ${h[m.heap]} a ${h[m.heap] ^ x}.` }
  },
  criterio: (rnd) => card('criterio', rnd, IDEAS),
  resta: (rnd) => {
    const k = span(rnd, 2, 5)
    const n = span(rnd, k + 3, 24)
    const r = n % (k + 1)
    if (!r) return { kind: 'resta', q: `Un solo montón de ${n}. Se quitan de 1 a ${k} por turno y gana quien quita la última. Te toca. ¿Qué pasa?`, ...choice(rnd, 'Pierdes si el rival no falla', ['Ganas quitando 1', `Ganas quitando ${k}`]), why: `${n} es múltiplo de ${k + 1}. Quites lo que quites, el rival completa ${k + 1} y vuelve a dejarte un múltiplo.` }
    return { kind: 'resta', q: `Un solo montón de ${n}. Se quitan de 1 a ${k} por turno y gana quien quita la última. ¿Cuántas quitas?`, ...choice(rnd, String(r), Array.from({ length: k }, (_, i) => String(i + 1))), why: `Deja un múltiplo de ${k + 1}: ${n} − ${r} = ${n - r}. Después, si el rival quita x, tú quitas ${k + 1} − x.` }
  },
  inversa: (rnd) => {
    const h = mix(rnd, [span(rnd, 2, 6), ...Array.from({ length: span(rnd, 1, 3) }, () => 1)])
    if (!misereWin(h)) return null
    const ones = h.filter((x) => x === 1).length
    return { kind: 'inversa', q: 'Versión inversa: pierde quien quita la última. Juega.', fig: { heaps: h }, judge: (m) => {
      const left = after(h, m)
      const rule = `Hay ${ones} ${ones === 1 ? 'montón' : 'montones'} de 1. Tienes que dejar un número impar de unos: el montón grande ${ones % 2 ? 'se quita entero' : 'se deja en 1'}.`
      return misereWin(left) ? { good: false, text: rule } : { good: true, text: `Dejas ${left.filter(Boolean).length} montones de 1. Se irán quitando de uno en uno y la última le toca al rival.` }
    } }
  },
}

const school: School = {
  id: 'nim', name: 'Nim', word: 'SUMA',
  lede: 'Nim está resuelto: existe una receta que gana siempre que se pueda ganar. Aquí la construyes paso a paso hasta entender por qué funciona.',
  branches: [
    { letter: 'S', name: 'Separa', question: '¿De qué grupos está hecho cada montón?', ideas: [
      { id: 'grupos', title: 'Grupos de 8, 4, 2 y 1', rule: 'El grupo más grande que quepa, y repite.', why: 'Todo número se escribe de una sola manera como suma de 8, 4, 2 y 1 sin repetir. Por eso dos personas siempre llegan a la misma separación.', module: 'separa' },
      { id: 'montones', title: 'Un montón son varios', rule: 'Mira 6 y ve 4 y 2.', why: 'Los montones no se comparan enteros. Se comparan por los grupos que llevan dentro.', module: 'separa' },
      { id: 'jugadas', title: 'Cada ficha es una jugada', rule: 'Jugadas posibles = fichas en la mesa.', why: 'De un montón de 5 puedes quitar 1, 2, 3, 4 o 5. Sumando todos los montones sabes cuántas opciones hay.', module: 'reglas' },
      { id: 'final', title: 'El final más simple', rule: 'Un solo montón: llévatelo entero.', why: 'Todo el análisis se apoya en este caso. Nunca dejes un solo montón al rival.', module: 'reglas' },
    ] },
    { letter: 'U', name: 'Une pares', question: '¿Qué grupos se cancelan entre sí?', ideas: [
      { id: 'espejo', title: 'El espejo', rule: 'Dos iguales: copia al rival.', why: 'Con dos montones iguales, cada jugada suya tiene respuesta idéntica en el otro. Siempre te queda algo que quitar después de él.', module: 'espejo' },
      { id: 'cancela', title: 'Dos grupos iguales se anulan', rule: 'Pares fuera, impares quedan.', why: 'Es el mismo espejo, aplicado a grupos en lugar de montones enteros.', module: 'parejas' },
      { id: 'tercero', title: 'Dos iguales y uno suelto', rule: 'Quita el suelto y copia.', why: 'Los iguales ya se cancelan. Al quitar el tercero, el espejo queda a tu favor.', module: 'parejas' },
      { id: 'columnas', title: 'Cuenta por columnas', rule: 'Todos los 4, luego los 2, luego los 1.', why: 'Contar un tipo de grupo cada vez evita perder la cuenta con cuatro o cinco montones.', module: 'parejas' },
    ] },
    { letter: 'M', name: 'Mira qué sobra', question: '¿Queda algún grupo sin pareja?', ideas: [
      { id: 'cero', title: 'No sobra nada', rule: 'Suma 0 y te toca: vas perdiendo.', why: 'Cualquier jugada rompe un par y el rival puede rehacerlo.', module: 'suma' },
      { id: 'algo', title: 'Sobra algo', rule: 'Suma distinta de 0: hay jugada ganadora.', why: 'Siempre existe un montón que se puede reducir para emparejarlo todo.', module: 'suma' },
      { id: 'pn', title: 'Ganadora o perdedora', rule: 'Perdedora: todas tus salidas ayudan al otro.', why: 'Se demuestra desde el final hacia atrás. Una posición es ganadora si al menos una jugada lleva a una perdedora.', module: 'atras' },
      { id: 'decidido', title: 'Decidido desde el inicio', rule: 'Sin azar ni secretos, todo está escrito.', why: 'En juegos finitos con información completa y sin empates, uno de los dos tiene estrategia ganadora.', module: 'atras' },
    ] },
    { letter: 'A', name: 'Ajusta', question: '¿Qué montón cambio, y a cuánto?', ideas: [
      { id: 'mayor', title: 'Busca el grupo suelto mayor', rule: 'Toca un montón que lo tenga.', why: 'Quitar fichas solo puede bajar el montón. Eso exige apagar un grupo grande antes de encender otros más pequeños.', module: 'ajusta' },
      { id: 'cambia', title: 'Cambia los grupos sueltos', rule: 'Si lo tiene, quítalo; si no, ponlo.', why: 'El montón elegido debe quedar con los grupos que emparejan a todos los demás.', module: 'ajusta' },
      { id: 'perdiendo', title: 'Si vas perdiendo, alarga', rule: 'Quita una y espera el fallo.', why: 'No hay jugada buena, pero más turnos significan más ocasiones de error para el rival.', module: 'perdiendo' },
      { id: 'variante', title: 'Cambian las reglas', rule: 'Busca qué total puedes completar siempre.', why: 'En cada variante hay una cantidad que tú puedes rehacer después de cualquier jugada del rival. Encontrarla es resolver el juego.', module: 'variantes' },
    ] },
  ],
  decide: { title: 'La jugada, en cuatro pasos', lede: 'Siempre los mismos, siempre en este orden.', rungs: [
    { q: 'Separa cada montón.', a: 'En grupos de 8, 4, 2 y 1.' },
    { q: 'Tacha los pares.', a: 'Dos grupos iguales de montones distintos se anulan.' },
    { q: '¿Sobra algo?', a: 'Si no, alarga. Si sobra, puedes ganar.' },
    { q: 'Arregla un montón.', a: 'Uno que tenga el grupo suelto mayor, hasta que no sobre nada.' },
  ] },
  modules: [
    { id: 'reglas', stage: 'Desde cero', title: 'Las reglas', goal: 'Saber qué se puede hacer en un turno y cómo termina.', drills: ['legales', 'remate'], steps: [
      { text: 'Hay varios montones de fichas. En tu turno eliges un solo montón y quitas las que quieras: una, algunas o todas.', fig: { heaps: [3, 4, 5] } },
      { text: 'No puedes tocar dos montones a la vez ni pasar. Gana quien quita la última ficha de la mesa.', fig: { heaps: [1, 0, 2] } },
      { text: 'Si queda un solo montón y te toca, ganas: te lo llevas entero. Por eso dejarle un único montón al rival es perder.', fig: { heaps: [0, 6, 0] } },
      { text: 'No hay azar ni nada oculto. Los dos ven lo mismo, así que la diferencia la hace solo quien entiende la estructura.' },
    ] },
    { id: 'espejo', stage: 'Une pares', title: 'El espejo', goal: 'Ganar siempre con dos montones desiguales.', drills: ['espejo'], steps: [
      { text: 'Dos montones iguales y le toca al rival. Quite lo que quite, tú quitas lo mismo del otro.', fig: { heaps: [4, 4] } },
      { text: 'Siempre tendrás respuesta. Si él puede jugar, tú también. Por tanto, la última ficha es tuya.', fig: { heaps: [4, 2] } },
      { text: 'Si te toca a ti con dos montones distintos, iguálalos. Aquí quitas 3 del primero.', fig: { heaps: [7, 4] } },
      { text: 'Si te toca con dos iguales, el espejo es del rival. Solo te queda esperar un error.', fig: { heaps: [5, 5] } },
    ] },
    { id: 'atras', stage: 'Mira qué sobra', title: 'Desde el final hacia atrás', goal: 'Clasificar posiciones en ganadoras y perdedoras.', drills: ['pn'], steps: [
      { text: 'Mesa vacía y te toca: ya perdiste, porque el otro quitó la última. Es la primera posición perdedora.' },
      { text: 'Una posición es ganadora si alguna jugada lleva a una perdedora. Basta con una.', fig: { heaps: [3] } },
      { text: 'Es perdedora si todas las jugadas llevan a ganadoras. Aquí, quitar uno deja un solo montón al rival.', fig: { heaps: [1, 1] } },
      { text: '1, 2 y 3 es perdedora. Compruébalo: cada una de tus seis jugadas deja dos montones distintos, o dos iguales y uno suelto. Todas ganan para el otro.', fig: { heaps: [1, 2, 3] } },
      { text: 'Este método, razonar hacia atrás, resuelve cualquier juego finito sin azar. El problema es que con montones grandes hay demasiadas posiciones. Hace falta un atajo.' },
    ] },
    { id: 'separa', stage: 'Separa', title: 'Grupos de 8, 4, 2 y 1', goal: 'Descomponer cualquier montón sin pensarlo.', drills: ['potencias'], steps: [
      { text: 'El atajo empieza por mirar cada montón como varios grupos. Solo se permiten grupos de 8, 4, 2 y 1, sin repetir.' },
      { text: 'Toma el más grande que quepa y sigue con el resto. 6: cabe 4 y quedan 2. Entonces 6 = 4 + 2.', fig: { heaps: [6], bits: true } },
      { text: '13: cabe 8, quedan 5; cabe 4, queda 1. 13 = 8 + 4 + 1.', fig: { heaps: [13], bits: true } },
      { text: 'Cada número tiene una sola separación. Es lo mismo que escribirlo en binario: grupo presente, 1; ausente, 0.', fig: { heaps: [3, 5, 6], bits: true } },
    ] },
    { id: 'parejas', stage: 'Une pares', title: 'Cancelar pares', goal: 'Ver qué grupos se anulan entre montones.', drills: ['columna'], steps: [
      { text: 'Dos grupos iguales en montones distintos forman un espejo pequeño y se anulan.', fig: { heaps: [5, 4], bits: true } },
      { text: 'Aquí los 4 se cancelan y sobra un 1. Es como si solo quedara una ficha suelta.', fig: { heaps: [5, 4], bits: true } },
      { text: 'Con tres montones cuenta por columnas. Grupos de 4: dos. Grupos de 2: dos. Grupos de 1: dos. No sobra nada.', fig: { heaps: [3, 5, 6], bits: true } },
      { text: 'Lo que importa es si hay un número par o impar de cada grupo. Tres grupos de 2: dos se anulan y sobra uno.', fig: { heaps: [2, 3, 6], bits: true } },
    ] },
    { id: 'suma', stage: 'Mira qué sobra', title: 'La suma nim', goal: 'Calcular lo que sobra y saber quién va ganando.', drills: ['suma', 'pn'], steps: [
      { text: 'Suma nim es el total de los grupos que quedaron sin pareja. No es la suma normal.', fig: { heaps: [3, 4, 5], bits: true } },
      { text: 'En 3, 4 y 5 los 4 se cancelan y los 1 también. Sobra un 2: la suma nim es 2.', fig: { heaps: [3, 4, 5], bits: true } },
      { text: 'Si la suma es 0 y te toca, pierdes contra un rival perfecto. Si es distinta de 0, puedes ganar. Lo demostró Charles Bouton en 1901.' },
      { text: 'La razón: desde 0, tocar un solo montón siempre deja algo suelto. Desde algo suelto, siempre hay una jugada que vuelve a 0. Y la mesa vacía es 0.' },
    ] },
    { id: 'ajusta', stage: 'Ajusta', title: 'La jugada ganadora', goal: 'Encontrarla con tres montones, siempre.', drills: ['ajusta', 'cual'], steps: [
      { text: 'Sobra un 2 en 3, 4 y 5. Busca un montón que contenga un 2: solo el 3 = 2 + 1.', fig: { heaps: [3, 4, 5], bits: true } },
      { text: 'Quítale ese 2: el 3 baja a 1. Ahora todo está en pares.', fig: { heaps: [1, 4, 5], bits: true } },
      { text: 'Si sobran varios grupos, mira el mayor. Aquí sobran 4 y 2. El montón que lo tiene es el 7.', fig: { heaps: [7, 3, 2], bits: true } },
      { text: 'En ese montón, cambia cada grupo suelto: si lo tiene, quítalo; si no lo tiene, ponlo. 7 = 4 + 2 + 1 pierde el 4 y el 2, y queda en 1.', fig: { heaps: [1, 3, 2], bits: true } },
      { text: 'Poner un grupo parece imposible, porque solo se quitan fichas. Pero al apagar el grupo mayor sobra espacio: bajar de 4 a 3 quita un 4 y pone un 2 y un 1.', fig: { heaps: [4, 1, 2], bits: true } },
    ] },
    { id: 'perdiendo', stage: 'Ajusta', title: 'Cuando vas perdiendo', goal: 'Reconocerlo y dar guerra.', drills: ['pn', 'criterio'], steps: [
      { text: 'Si no sobra nada, ninguna jugada gana. Saberlo a tiempo evita gastar energía buscando.', fig: { heaps: [2, 4, 6] } },
      { text: 'Tu mejor plan es práctico: quita pocas fichas, mantén muchos montones y deja posiciones difíciles de calcular.' },
      { text: 'Un rival que no conoce la suma acierta por casualidad pocas veces. En cuanto falle, sobrará algo y mandas tú.' },
      { text: 'Al revés también: cuando vas ganando, simplifica. Entre dos jugadas ganadoras, prefiere la que deja menos fichas.' },
    ] },
    { id: 'variantes', stage: 'Más allá', title: 'Cambiar las reglas', goal: 'Resolver juegos parecidos con la misma idea.', drills: ['resta', 'inversa'], steps: [
      { text: 'Un solo montón, y se quitan de 1 a 3 por turno. Ahora la cantidad que siempre puedes completar es 4: si él quita 1, tú 3; si quita 2, tú 2.' },
      { text: 'Por eso las posiciones perdedoras son los múltiplos de 4. En general, si se quitan de 1 a k, son los múltiplos de k + 1.' },
      { text: 'Versión inversa: pierde quien quita la última. Se juega igual que siempre mientras haya dos o más montones mayores que 1.', fig: { heaps: [3, 4, 5] } },
      { text: 'El cambio llega cuando solo queda un montón mayor que 1. Entonces debes dejar un número impar de montones de una ficha.', fig: { heaps: [4, 1, 1] } },
      { text: 'La lección que sirve fuera de aquí: busca lo que puedes mantener constante haga lo que haga el otro.' },
    ] },
    { id: 'todo', stage: 'Todo junto', title: 'SUMA completo', goal: 'Aplicar la receta con cuatro montones.', drills: ['cuatro', 'pn', 'cual', 'cuatro', 'criterio', 'ajusta', 'resta', 'cuatro'], steps: [
      { text: 'Separa, Une pares, Mira qué sobra, Ajusta. Con cuatro montones nada cambia: solo hay una fila más.', fig: { heaps: [1, 3, 5, 7], bits: true } },
      { text: 'Para ir rápido, tacha primero montones enteros iguales. Luego trabaja solo con el resto.' },
      { text: 'Practica hasta decir la suma sin escribir. Después, juega el nivel más alto: la máquina no falla, así que tú tampoco puedes.' },
    ] },
  ],
  note: 'Todo lo de esta escuela está demostrado: no son consejos, es la solución exacta del juego. Los ejercicios se corrigen con ella.',
  after: 'Activa el entrenador en la partida: muestra las cuatro letras tapadas y calcula la suma contigo. Quítalo cuando ya no lo mires.',
  Figure,
  make: (kind, rnd) => MAKE[kind](rnd),
}
export default school

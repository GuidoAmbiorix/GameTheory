import type { Drill, Rnd, School } from '@/modules/school/types'
import { card, list, mix, numbers, pick, span, type Card } from '@/modules/school/kit'
import { PAY, STRATEGIES, posterior, reply, score, stateAfter, type Act, type Round, type Strategy } from '../logic/dilemma'
import TableFig from './figs/TableFig.vue'

const SAY = { C: 'coopera', D: 'traiciona' }
const YOU = { C: 'Cooperas', D: 'Traicionas' }
/** Sin la moneda: el resto responde siempre igual a lo mismo. */
const SURE = STRATEGIES.filter((s) => s.id !== 'azar')
export const run = (s: Strategy, mine: Act[]): Round[] => mine.reduce<Round[]>((h, m) => [...h, { mine: m, theirs: reply(s, h, 0, () => 0.5) }], [])
const table = (h: Round[]) => ({ head: ['Ronda', 'Tú', 'El otro'], rows: h.map((r, k) => [String(k + 1), SAY[r.mine], SAY[r.theirs]]) })
const acts = (rnd: Rnd, n: number) => Array.from({ length: n }, (): Act => (rnd() < 0.4 ? 'D' : 'C'))

const IDEAS: Card[] = [
  ['Es la última ronda, seguro, y no se volverán a ver. ¿Qué paga más?', ['Traicionar', 'Cooperar', 'Igual'], 0, 'Sin futuro no hay castigo posible. Por eso las relaciones con final conocido se deterioran al acercarse.'],
  ['No se sabe cuándo acabará la relación. ¿Qué cambia?', ['Cooperar puede sostenerse', 'Nada', 'Conviene traicionar antes'], 0, 'Siempre hay un mañana en el que la traición de hoy se cobra. Es la sombra del futuro.'],
  ['Juegas contra «ojo por ojo» y un error te hace traicionar una vez. Ambos responden igual. ¿Qué pasa?', ['Se alternan castigos sin fin', 'Se olvida solo', 'Gana el primero'], 0, 'Cada uno copia al otro y el eco no para. Perdonar de vez en cuando rompe la cadena.'],
  ['¿Qué tenían en común las estrategias que mejor funcionaron en los torneos de Axelrod?', ['No traicionaban primero', 'Eran las más complejas', 'Castigaban para siempre'], 0, 'Eran amables, respondían a la traición, perdonaban y se entendían. Ojo por ojo reunía las cuatro.'],
  ['El otro coopera siempre, hagas lo que hagas. Mirando solo tus puntos, ¿qué paga más?', ['Traicionar', 'Cooperar', 'Alternar'], 0, 'Si no reacciona, nada te frena: 5 contra 3. Por eso quien nunca responde invita a que lo exploten. Que convenga en puntos no lo hace justo.'],
  ['Quieres que cooperen contigo a largo plazo. ¿Qué ayuda?', ['Que tu respuesta sea fácil de prever', 'Ser impredecible', 'Amenazar mucho'], 0, 'Si el otro entiende que cooperar trae cooperación y traicionar trae castigo, elegirá mejor.'],
]
const MAKE: Record<string, (rnd: Rnd) => Drill | null> = {
  pago: (rnd) => {
    const [m, t] = [pick(rnd, ['C', 'D'] as Act[]), pick(rnd, ['C', 'D'] as Act[])]
    return { kind: 'pago', q: `${YOU[m]} y el otro ${SAY[t]}. ¿Cuántos puntos ganas?`, options: ['0', '1', '3', '5'], answer: [0, 1, 3, 5].indexOf(PAY[m][t]), why: `Tú ${PAY[m][t]}, él ${PAY[t][m]}. Los dos cooperan: 3 y 3. Los dos traicionan: 1 y 1. Uno solo traiciona: 5 para él y 0 para el otro.` }
  },
  suma: (rnd) => {
    const h = run(pick(rnd, SURE), acts(rnd, 4))
    return { kind: 'suma', q: '¿Cuántos puntos llevas?', fig: table(h), ...numbers(rnd, score(h), pick(rnd, [1, 2]), 0), why: `${h.map((r) => PAY[r.mine][r.theirs]).join(' + ')} = ${score(h)}.` }
  },
  sigue: (rnd) => {
    const s = pick(rnd, SURE.filter((x) => !['santa', 'traidora'].includes(x.id)))
    const h = run(s, acts(rnd, span(rnd, 2, 4)))
    const next = reply(s, h, 0, () => 0.5)
    return { kind: 'sigue', q: `El otro es «${s.name}»: ${s.text.toLowerCase()} ¿Qué hará en la próxima ronda?`, fig: table(h), options: ['Cooperar', 'Traicionar'], answer: next === 'C' ? 0 : 1, why: `Aplica su regla a lo que ya pasó: ${s.text} Con esta historia, ${SAY[next]}.` }
  },
  quien: (rnd) => {
    const s = pick(rnd, SURE)
    const pool = mix(rnd, [s, ...mix(rnd, SURE.filter((x) => x !== s)).slice(0, 3)])
    const h = run(s, acts(rnd, span(rnd, 3, 5)))
    const post = posterior(pool, h, 0)
    if (post[0].p < 0.999) return null
    const out = pool.filter((x) => x !== s).map((x) => { const k = h.findIndex((r, i) => reply(x, h.slice(0, i), 0, () => 0.5) !== r.theirs); return `${x.name}, en la ronda ${k + 1}` })
    return { kind: 'quien', q: '¿Con quién estás jugando?', fig: table(h), options: pool.map((x) => x.name), answer: pool.indexOf(s), why: `${s.name}: ${s.text} Las otras habrían jugado distinto: ${list(out)}.` }
  },
  prueba: (rnd) => {
    const [a, b] = mix(rnd, SURE)
    const h = run(a, acts(rnd, span(rnd, 1, 3)).map((x) => (rnd() < 0.7 ? 'C' : x)))
    if (posterior([a, b], h, 0)[1].p < 0.4) return null
    const [x, y] = [stateAfter(a, h), stateAfter(b, h)]
    const [ra, rb] = [reply(a, h, 0, () => 0.5), reply(b, h, 0, () => 0.5)]
    if (ra !== rb) return null
    const tells = (['C', 'D'] as Act[]).filter((m) => a.coop[a.next(x, m, ra)] !== b.coop[b.next(y, m, rb)])
    if (tells.length !== 1) return null
    return { kind: 'prueba', q: `Dudas entre «${a.name}» y «${b.name}». ¿Qué jugada de ahora las distinguirá en la ronda siguiente?`, fig: table(h), options: ['Cooperar', 'Traicionar'], answer: tells[0] === 'C' ? 0 : 1, why: `Si ${tells[0] === 'C' ? 'cooperas' : 'traicionas'}, después ${a.name.toLowerCase()} ${SAY[a.coop[a.next(x, tells[0], ra)] ? 'C' : 'D']} y ${b.name.toLowerCase()} ${SAY[b.coop[b.next(y, tells[0], rb)] ? 'C' : 'D']}. Con la otra jugada harían lo mismo.` }
  },
  plan: (rnd) => {
    const s = pick(rnd, SURE)
    const n = pick(rnd, [6, 8, 10])
    const plans = [['Cooperar siempre', () => 'C'], ['Traicionar siempre', () => 'D'], ['Alternar, empezando por cooperar', (k: number) => (k % 2 ? 'D' : 'C')]] as [string, (k: number) => Act][]
    const pts = plans.map(([, f]) => score(run(s, Array.from({ length: n }, (_, k) => f(k)))))
    const top = Math.max(...pts)
    if (pts.filter((p) => p >= top - 1).length > 1) return null
    return { kind: 'plan', q: `${n} rondas contra «${s.name}» (${s.text.toLowerCase().replace(/\.$/, '')}). ¿Qué plan suma más?`, options: plans.map((p) => p[0]), answer: pts.indexOf(top), why: `${plans.map((p, k) => `${p[0]}: ${pts[k]}`).join('. ')}.` }
  },
  ideas: (rnd) => card('ideas', rnd, IDEAS),
}
const TFT = STRATEGIES.find((s) => s.id === 'espejo')!
const GRIM = STRATEGIES.find((s) => s.id === 'rencor')!
const school: School = {
  id: 'dilema', name: 'Rival oculto', word: 'PACTO',
  lede: 'Una traición paga hoy y cuesta mañana. PACTO sirve para averiguar con quién tratas y sostener la cooperación sin dejarte usar.',
  branches: [
    { letter: 'P', name: 'Pagos', question: '¿Qué gano en cada caso?', ideas: [
      { id: 'cuatro', title: 'Cuatro resultados', rule: '5 traiciono solo, 3 los dos bien, 1 los dos mal, 0 me traicionan.', why: 'El orden es lo que crea el dilema: traicionar paga más en cada caso, y los dos juntos acaban peor.', module: 'pagos' },
      { id: 'largo', title: 'Suma toda la relación', rule: '5 hoy contra 3 cada día.', why: 'Una traición que rompe diez rondas de cooperación cuesta mucho más de lo que dio.', module: 'pagos' },
    ] },
    { letter: 'A', name: 'Abre bien', question: '¿Cómo empiezo?', ideas: [
      { id: 'amable', title: 'Coopera primero', rule: 'Nunca seas el primero en traicionar.', why: 'Con los recíprocos, una mala apertura inicia una guerra que nadie quería.', module: 'abrir' },
      { id: 'claro', title: 'Que se te entienda', rule: 'Reglas simples, respuestas previsibles.', why: 'Si el otro no puede anticipar tu reacción, tampoco puede elegir cooperar por ella.', module: 'abrir' },
    ] },
    { letter: 'C', name: 'Clasifica', question: '¿Qué estrategia explica lo que hizo?', ideas: [
      { id: 'reaccion', title: 'Mira la reacción', rule: 'Lo que hace después de mi traición lo delata.', why: 'Mientras todos cooperan, los pacientes, los rencorosos y los ingenuos se ven iguales.', module: 'quien' },
      { id: 'tacha', title: 'Tacha las que no encajan', rule: 'Una ronda imposible: fuera.', why: 'Si nadie se equivoca, una sola contradicción elimina una estrategia.', module: 'quien' },
      { id: 'prueba', title: 'Probar cuesta', rule: '¿Lo que aprenda vale lo que arriesgo?', why: 'Una traición informa, y contra la rencorosa arruina todo lo que queda.', module: 'probar' },
    ] },
    { letter: 'T', name: 'Tiempo', question: '¿Cuánto futuro queda?', ideas: [
      { id: 'sombra', title: 'La sombra del futuro', rule: 'Mucho por delante: cooperar se sostiene.', why: 'El castigo solo importa si habrá ocasión de aplicarlo.', module: 'futuro' },
      { id: 'final', title: 'El final conocido', rule: 'Última ronda: nada la protege.', why: 'Y si la última está perdida, la penúltima también pierde su freno. Por eso conviene no fijar un final.', module: 'futuro' },
    ] },
    { letter: 'O', name: 'Olvida o castiga', question: '¿Cómo respondo a una traición?', ideas: [
      { id: 'responde', title: 'Responde pronto', rule: 'Una traición, una respuesta.', why: 'Quien nunca responde enseña que traicionarlo es gratis.', module: 'responder' },
      { id: 'perdona', title: 'Y vuelve', rule: 'Si coopera otra vez, tú también.', why: 'Castigar para siempre convierte un error en una pérdida permanente.', module: 'responder' },
      { id: 'ruido', title: 'Pudo ser un error', rule: 'Con ruido, perdona alguna.', why: 'Si las acciones a veces salen mal, la respuesta exacta produce ecos de castigo. Un poco de paciencia los corta.', module: 'responder' },
    ] },
  ],
  decide: { title: 'Y para decidir', lede: 'Baja y detente en la primera que se cumpla.', rungs: [
    { q: '¿Es la última ronda?', a: 'Solo por puntos, traicionar paga más. Fuera del juego cuenta también tu reputación.' },
    { q: '¿Sé que no reacciona?', a: 'Entonces nada de lo que haga cambia su jugada.' },
    { q: '¿Responde a lo que hago?', a: 'Coopera.' },
    { q: '¿Aún no sé quién es?', a: 'Coopera y observa. Prueba solo si queda mucho juego.' },
    { q: '¿Me traicionó?', a: 'Responde una vez y vuelve a cooperar si él vuelve.' },
  ] },
  modules: [
    { id: 'pagos', stage: 'Desde cero', title: 'El dilema', goal: 'Saber los cuatro pagos de memoria.', drills: ['pago', 'suma'], steps: [
      { text: 'Dos personas eligen a la vez: cooperar o traicionar. Los dos cooperan: 3 cada uno. Los dos traicionan: 1 cada uno.' },
      { text: 'Si solo uno traiciona, gana 5 y el otro 0.', fig: { matrix: { a: [[3, 0], [5, 1]], b: [[3, 5], [0, 1]] } } },
      { text: 'Aquí Arriba e Izquierda es cooperar. Traicionar te da más en cada columna: es dominante si se juega una vez.', fig: { matrix: { a: [[3, 0], [5, 1]], b: [[3, 5], [0, 1]] } } },
      { text: 'Pero si los dos razonan así, sacan 1 en lugar de 3. Ese es el dilema.' },
      { text: 'Al repetirse muchas veces, todo cambia: tu jugada de hoy puede modificar la suya de mañana.' },
    ] },
    { id: 'galeria', stage: 'Clasifica', title: 'La galería de rivales', goal: 'Predecir a cada estrategia.', drills: ['sigue'], steps: [
      { text: 'Los que no reaccionan: siempre coopera, siempre traiciona y al azar. Hagas lo que hagas, siguen igual.' },
      { text: 'Ojo por ojo: empieza cooperando y copia tu jugada anterior.', fig: table(run(TFT, ['C', 'D', 'C', 'C'])) },
      { text: 'Rencorosa: coopera hasta tu primera traición. Después, nunca más.', fig: table(run(GRIM, ['C', 'D', 'C', 'C'])) },
      { text: 'Ojo por dos ojos necesita dos traiciones seguidas. Recelosa es ojo por ojo, pero empieza traicionando.' },
      { text: 'Gana-sigue, pierde-cambia: coopera si en la ronda anterior los dos hicieron lo mismo. Si no coincidieron, traiciona.' },
    ] },
    { id: 'quien', stage: 'Clasifica', title: '¿Quién es?', goal: 'Identificar por eliminación.', drills: ['quien'], steps: [
      { text: 'Recorre la historia ronda por ronda. En cada una pregunta qué habría hecho cada sospechoso.', fig: table(run(GRIM, ['C', 'D', 'C', 'C'])) },
      { text: 'Ronda 4: tú cooperaste en la 3 y aun así traiciona. Ojo por ojo habría cooperado. Queda la rencorosa.', fig: table(run(GRIM, ['C', 'D', 'C', 'C'])) },
      { text: 'La primera ronda ya informa: solo la recelosa y la que siempre traiciona empiezan mal, o el azar.' },
      { text: 'Si las acciones pueden fallar, no elimines: baja la probabilidad y sigue observando.' },
    ] },
    { id: 'probar', stage: 'Clasifica', title: 'Probar con cuidado', goal: 'Elegir la jugada que más informa.', drills: ['prueba', 'quien'], steps: [
      { text: 'Si llevas cinco rondas de cooperación mutua, tienes cinco datos que no distinguen casi a nadie.' },
      { text: 'Una traición separa a ingenuos, recíprocos y rencorosos. Pero una vez con la rencorosa es para siempre.' },
      { text: 'Compara: ¿cuánto ganaría sabiéndolo?, ¿cuánto pierdo si es la peor posibilidad? Con mucho juego por delante, ambas cosas crecen.' },
      { text: 'A veces cooperar también informa: tras una traición, ver si perdona separa a ojo por ojo de la rencorosa.' },
    ] },
    { id: 'abrir', stage: 'Abre bien', title: 'Qué plan rinde más', goal: 'Comparar planes completos, no rondas sueltas.', drills: ['plan'], steps: [
      { text: 'Diez rondas contra ojo por ojo. Cooperar siempre: 30. Traicionar siempre: 5 y nueve de 1, 14.' },
      { text: 'Alternar da 3 al empezar y luego 5 y 0 por turnos: cerca de 2,5 de media. Tampoco alcanza.' },
      { text: 'Contra quien nunca reacciona, la cuenta se invierte. Por eso identificar vale puntos.' },
      { text: 'Si no sabes nada, abrir cooperando te da acceso a todos los que responden bien. Es la apuesta sensata.' },
    ] },
    { id: 'futuro', stage: 'Tiempo', title: 'La sombra del futuro', goal: 'Ver cómo el horizonte cambia la decisión.', drills: ['ideas', 'plan'], steps: [
      { text: 'Traicionar da 2 puntos extra hoy: 5 en lugar de 3. A cambio pierdes 2 por cada ronda de castigo: 1 en lugar de 3.' },
      { text: 'Contra un castigo permanente, con dos rondas de futuro ya no compensa. Con cero, sí.' },
      { text: 'Si ambos saben cuál es la última, el freno desaparece ahí, y luego en la penúltima. En la práctica la gente coopera más de lo que predice esa lógica.' },
      { text: 'Aplicación: relaciones largas, encuentros frecuentes y finales sin fecha favorecen la cooperación.' },
    ] },
    { id: 'responder', stage: 'Olvida o castiga', title: 'Castigar y perdonar', goal: 'Responder sin iniciar una guerra.', drills: ['ideas', 'sigue'], steps: [
      { text: 'No responder invita a repetir. Responder de más rompe la relación. La medida útil es una por una.' },
      { text: 'Robert Axelrod organizó torneos por computadora de este juego. Ganó ojo por ojo, una de las reglas más simples: amable, responde, perdona y se entiende.' },
      { text: 'No es invencible: nunca saca más que su rival directo. Gana porque logra muchas relaciones buenas.' },
      { text: 'Cuando hay malentendidos, ojo por ojo se atasca en ecos de castigo. Perdonar alguna traición suelta funciona mejor ahí.' },
    ] },
    { id: 'todo', stage: 'Todo junto', title: 'PACTO completo', goal: 'Identificar y decidir en la misma partida.', drills: ['quien', 'plan', 'prueba', 'sigue', 'ideas', 'quien', 'suma', 'plan'], steps: [
      { text: 'Pagos, Abre bien, Clasifica, Tiempo, Olvida o castiga. Al inicio domina la segunda; a mitad, la tercera; al final, la cuarta.' },
      { text: 'El juego mide puntos. En la vida también cuenta lo que tus actos dicen de ti a quienes miran: esa es otra repetición.' },
    ] },
  ],
  note: 'Los ejercicios se calculan jugando cada estrategia. Los resultados de los torneos dependen de quién participa: ojo por ojo no es la mejor contra cualquier grupo.',
  after: 'En el juego, coopera al inicio, anota la reacción a cada traición y tacha sospechosos. Tres estrellas exige identificar y sumar.',
  Figure: TableFig,
  make: (kind, rnd) => MAKE[kind](rnd),
}
export default school

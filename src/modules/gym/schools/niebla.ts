import type { Drill, Rnd, School } from '@/modules/school/types'
import { card, choice, mix, numbers, pick, span, type Card } from '@/modules/school/kit'
import { LAPSE_MS, mean, median } from '../logic/stats'
import TableFig from './figs/TableFig.vue'

const YESNO = ['Es una buena conclusión', 'Es demasiado pronto', 'No se deduce']
const CLAIMS: Card[] = [
  ['Ayer dormiste 5 horas y hoy reaccionas 30 ms más lento. Conclusión: dormir poco te frena.', YESNO, 1, 'Un día contra otro mezcla sueño, hora, café y azar. Hacen falta varios de cada tipo.'],
  ['En 8 días con más de 7 horas y 8 con menos, siempre a la misma hora, la diferencia media es de 35 ms. Conclusión: tu alerta va con tu sueño.', YESNO, 0, 'Varios días a cada lado y la misma hora: es una pista sólida sobre ti. Aún podría influir algo que cambia a la vez, como el estrés.'],
  ['Tu mediana es 290 ms y la de un amigo 250. Conclusión: tienes niebla mental.', YESNO, 2, 'La edad, la pantalla y el teléfono cambian los milisegundos. Compárate contigo y en el mismo aparato.'],
  ['Llevas dos semanas con el mismo resultado de siempre, pero te sientes espeso. Conclusión: no te pasa nada.', YESNO, 2, 'La prueba mide alerta, no todo lo que notas. Sentirte mal cuenta aunque el número sea normal.'],
  ['Mejoras 20 ms en la primera semana de pruebas. Conclusión: tu cerebro está más despejado.', YESNO, 1, 'Al principio también mejoras porque te acostumbras a la prueba. Espera a que se estabilice.'],
  ['Hoy la mediana es la de siempre, pero tuviste muchos más lapsos. Conclusión: hoy tu atención estuvo menos estable.', YESNO, 0, 'Los lapsos captan justo lo que la mediana esconde.'],
]
const TEST: Card[] = [
  ['Quieres saber si caminar te despeja. ¿Qué plan informa más?', ['Alternar días con y sin caminata, misma hora', 'Caminar un mes y ver cómo me siento', 'Caminar solo los días que me siento bien'], 0, 'Alternar reparte entre los dos grupos lo que cambia con el tiempo. Elegir los días buenos falsea la comparación.'],
  ['Quieres probar dormir más, menos café y ejercicio. ¿Cómo empiezas?', ['Un cambio cada vez', 'Los tres a la vez', 'El que más me guste, sin medir'], 0, 'Si cambias todo y mejoras, no sabrás qué funcionó.'],
  ['¿Cuándo haces la medición diaria?', ['A la misma hora', 'Cuando me acuerde', 'Cuando me siento lento'], 0, 'La alerta cambia mucho durante el día. Medir solo en los malos ratos da una imagen peor de la real.'],
  ['Hoy saliste muy lento sin explicación. ¿Qué haces?', ['Lo anoto y sigo', 'Lo borro', 'Repito hasta que salga bien'], 0, 'Borrar o repetir los malos días hace que tus datos digan lo que quieres. El azar también forma parte.'],
]
const CARE: Card[] = [
  ['La niebla dura varias semanas y te impide trabajar. ¿Qué sigue?', ['Consultar a un médico', 'Más ejercicios de reacción', 'Esperar a tener más datos'], 0, 'Problemas de sueño, tiroides, anemia, depresión o efectos de medicinas, entre otras causas, se pueden detectar en consulta.'],
  ['De repente te cuesta hablar, se te cae un lado de la cara o pierdes fuerza en un brazo. ¿Qué haces?', ['Llamar a emergencias ya', 'Hacer la prueba de reacción', 'Descansar y ver mañana'], 0, 'Son señales de un posible derrame cerebral. Cada minuto cuenta y ninguna prueba casera debe retrasarlo.'],
  ['Empezaste una medicina y desde entonces estás espeso. ¿Qué haces?', ['Hablar con quien la recetó', 'Dejarla por mi cuenta', 'Tomar el doble de café'], 0, 'Puede haber alternativas o ajustes. Suspender de golpe algunas medicinas es peligroso.'],
  ['¿Para qué puede servir tu registro en una consulta?', ['Para contar cuándo empezó y qué lo cambia', 'Para diagnosticarte solo', 'Para nada'], 0, 'Fechas, sueño y días malos ayudan a orientar. El diagnóstico lo hace quien te examina.'],
]
const MAKE: Record<string, (rnd: Rnd) => Drill | null> = {
  mediana: (rnd) => {
    const xs = Array.from({ length: pick(rnd, [5, 7]) }, () => span(rnd, 23, 33) * 10)
    if (rnd() < 0.7) xs[0] = span(rnd, 45, 80) * 10
    const m = median(xs)
    const s = [...xs].sort((a, b) => a - b)
    return { kind: 'mediana', q: '¿Cuál es la mediana de estas reacciones?', fig: { chips: xs }, ...choice(rnd, `${m} ms`, [...s.filter((x) => x !== m), Math.round(mean(xs))].map((x) => `${x} ms`)), why: `Ordenadas: ${s.join(', ')}. La del medio es ${m}. La media sería ${Math.round(mean(xs))}: un solo valor extremo la mueve.` }
  },
  lapsos: (rnd) => {
    const xs = Array.from({ length: 8 }, () => (rnd() < 0.3 ? span(rnd, 340, 620) : span(rnd, 220, 330)))
    const n = xs.filter((x) => x >= LAPSE_MS).length
    return { kind: 'lapsos', q: `¿Cuántos lapsos hay? (${LAPSE_MS} ms o más)`, fig: { chips: xs }, ...numbers(rnd, n, 1, 0, 8), why: n ? `Superan el límite: ${xs.filter((x) => x >= LAPSE_MS).join(', ')}.` : `Ninguna llega a ${LAPSE_MS}.` }
  },
  dia: (rnd) => {
    const base = Array.from({ length: 7 }, () => span(rnd, 24, 28) * 10)
    const same = mix(rnd, base)
    const bad = [...same].sort((a, b) => a - b).map((x, k) => (k >= 5 ? span(rnd, 38, 60) * 10 : x))
    const flip = rnd() < 0.5
    const [a, b] = flip ? [bad, base] : [base, bad]
    return { kind: 'dia', q: 'Dos días con mediana parecida. ¿En cuál fue más inestable tu atención?', fig: { head: ['Día', 'Reacciones (ms)'], rows: [['Lunes', mix(rnd, a).join(' · ')], ['Martes', mix(rnd, b).join(' · ')]] }, options: ['Lunes', 'Martes'], answer: flip ? 0 : 1, why: `El ${flip ? 'lunes' : 'martes'} tiene ${bad.filter((x) => x >= LAPSE_MS).length} lapsos y el otro ninguno. Las medianas son ${median(a)} y ${median(b)}: casi no lo muestran.` }
  },
  compara: (rnd) => {
    const n = span(rnd, 3, 4)
    const good = Array.from({ length: n }, () => span(rnd, 24, 27) * 10)
    const gap = pick(rnd, [20, 30, 40])
    const bad = good.map((x) => x + gap)
    const swap = mix(rnd, bad)
    return { kind: 'compara', q: '¿Cuánto más lento eres, de media, los días de poco sueño?', fig: { head: ['Días', 'Mediana de cada día'], rows: [['7 h o más', good.join(' · ')], ['Menos de 7 h', swap.join(' · ')]] }, ...numbers(rnd, gap, 10, 0, 999, (x) => `${x} ms`), why: `Media con más sueño: ${Math.round(mean(good))}. Con menos: ${Math.round(mean(swap))}. Diferencia: ${gap} ms. Con ${n} días por lado es una primera pista, no una prueba.` }
  },
  conclusion: (rnd) => { const [q, o, a, why] = pick(rnd, CLAIMS); return { kind: 'conclusion', q, options: o, answer: a, why } },
  ensayo: (rnd) => card('ensayo', rnd, TEST),
  cuidado: (rnd) => card('cuidado', rnd, CARE),
}
const school: School = {
  id: 'niebla', name: 'Chequeo de niebla', word: 'NUBE',
  lede: 'La sensación engaña; un número suelto, también. NUBE te enseña a medir tu alerta y a sacar conclusiones que aguanten.',
  branches: [
    { letter: 'N', name: 'Normal para mí', question: '¿Cuál es mi punto de partida?', ideas: [
      { id: 'propio', title: 'Compárate contigo', rule: 'Mi referencia soy yo, en mi aparato.', why: 'Pantallas y teléfonos añaden retrasos distintos. El número de otra persona no te dice nada.', module: 'base' },
      { id: 'misma', title: 'Misma hora, misma forma', rule: 'Cambia una cosa: el día.', why: 'La alerta sube y baja durante la jornada. Medir a horas distintas mide la hora.', module: 'base' },
      { id: 'primeros', title: 'Los primeros días no cuentan', rule: 'Una semana de rodaje.', why: 'Al inicio mejoras por aprender la prueba, no por estar más despierto.', module: 'base' },
    ] },
    { letter: 'U', name: 'Umbral', question: '¿Cuántas veces se apagó mi atención?', ideas: [
      { id: 'mediana', title: 'La mediana resume', rule: 'Ordena y toma la del medio.', why: 'Un estornudo no la mueve. Por eso describe tu velocidad típica mejor que la media.', module: 'numeros' },
      { id: 'lapso', title: 'Los lapsos avisan', rule: '355 ms o más: la atención se fue.', why: 'Con falta de sueño, lo que más crece son las respuestas muy lentas, no la velocidad típica.', module: 'lapsos' },
      { id: 'dos', title: 'Mira los dos números', rule: 'Velocidad y estabilidad son distintas.', why: 'Puedes ser rápido casi siempre y desaparecer a ratos. Al conducir, importa lo segundo.', module: 'lapsos' },
    ] },
    { letter: 'B', name: 'Busca patrones', question: '¿Qué tienen en común mis días malos?', ideas: [
      { id: 'grupos', title: 'Junta días parecidos', rule: 'Varios con, varios sin.', why: 'El promedio de varios días borra casualidades que uno solo no puede borrar.', module: 'comparar' },
      { id: 'causa', title: 'Coincidir no es causar', rule: '¿Qué más cambió ese día?', why: 'Los días de poco sueño quizá son también los de más trabajo.', module: 'comparar' },
      { id: 'todos', title: 'Anota también los raros', rule: 'No borres los días feos.', why: 'Si eliminas lo que no encaja, tus datos confirmarán cualquier cosa.', module: 'ensayar' },
    ] },
    { letter: 'E', name: 'Ensaya', question: '¿Qué cambio pruebo, y cuándo pido ayuda?', ideas: [
      { id: 'uno', title: 'Un cambio cada vez', rule: 'Tres cambios juntos no enseñan nada.', why: 'Solo así sabrás a cuál darle las gracias.', module: 'ensayar' },
      { id: 'alterna', title: 'Alterna días', rule: 'Con, sin, con, sin.', why: 'Reparte entre ambos grupos lo que cambia con las semanas.', module: 'ensayar' },
      { id: 'medico', title: 'Cuándo dejar de medir', rule: 'Semanas, o empeora: consulta.', why: 'La niebla persistente tiene causas que se detectan en una consulta. Una prueba en el teléfono no las ve.', module: 'cuidado' },
    ] },
  ],
  decide: { title: 'Qué hago con mi resultado', lede: 'Baja y detente donde se cumpla.', rungs: [
    { q: '¿Hay señales de alarma?', a: 'Debilidad súbita, dificultad para hablar, confusión repentina: emergencias.' },
    { q: '¿Dura semanas o me impide funcionar?', a: 'Consulta médica.' },
    { q: '¿Es un solo día malo?', a: 'Anótalo y sigue.' },
    { q: '¿Se repite con algo?', a: 'Compara varios días con y sin.' },
    { q: '¿Tengo una sospecha?', a: 'Prueba un solo cambio, alternando.' },
  ] },
  modules: [
    { id: 'numeros', stage: 'Desde cero', title: 'Qué mide la prueba', goal: 'Entender milisegundos y mediana.', drills: ['mediana'], steps: [
      { text: 'Aparece una señal y tocas lo antes posible, muchas veces. La prueba guarda cuánto tardas en cada una, en milésimas de segundo.' },
      { text: 'Mide alerta: la capacidad de estar atento y responder. No mide inteligencia ni memoria.' },
      { text: 'Para resumir se usa la mediana: ordena los valores y toma el del centro. Aquí, 260.', fig: { chips: [250, 270, 260, 700, 240] } },
      { text: 'La media sería 344, por culpa de un solo 700. La mediana describe mejor lo habitual.', fig: { chips: [250, 270, 260, 700, 240] } },
    ] },
    { id: 'lapsos', stage: 'Umbral', title: 'Los lapsos', goal: 'Detectar los apagones de atención.', drills: ['lapsos', 'dia'], steps: [
      { text: 'Pero ese 700 también cuenta algo: durante medio segundo no estabas ahí. Es un lapso.', fig: { chips: [250, 270, 260, 700, 240] } },
      { text: 'En la versión breve de la prueba se considera lapso una respuesta de 355 ms o más.' },
      { text: 'Tras dormir poco, la velocidad típica cambia algo, pero los lapsos crecen mucho. Por eso se miran los dos.' },
      { text: 'Tocar antes de la señal es una salida falsa. Muchas indican prisa o impaciencia, no rapidez.' },
    ] },
    { id: 'base', stage: 'Normal para mí', title: 'Tu línea base', goal: 'Saber cuál es tu número normal.', drills: ['conclusion', 'mediana'], steps: [
      { text: 'Haz la prueba una semana, a la misma hora y en el mismo aparato. No saques conclusiones todavía.' },
      { text: 'La primera semana sueles mejorar porque te acostumbras. Lo que venga después es tu base.' },
      { text: 'Fíjate también en cuánto varías de un día normal a otro. Un cambio menor que esa variación no significa nada.' },
    ] },
    { id: 'comparar', stage: 'Busca patrones', title: 'Comparar días', goal: 'Pasar de una impresión a un patrón.', drills: ['compara', 'conclusion'], steps: [
      { text: 'Separa los días en dos grupos: por ejemplo, 7 horas o más de sueño, y menos.', fig: { head: ['Días', 'Mediana de cada día'], rows: [['7 h o más', '250 · 260 · 240'], ['Menos de 7 h', '290 · 280 · 270']] } },
      { text: 'Medias: 250 y 280. Treinta milésimas de diferencia. Con tres días por lado es una pista; con diez, bastante más.', fig: { head: ['Días', 'Mediana de cada día'], rows: [['7 h o más', '250 · 260 · 240'], ['Menos de 7 h', '290 · 280 · 270']] } },
      { text: 'Pregunta siempre: ¿qué más cambió esos días? Quizá dormiste poco por estrés, y es el estrés.' },
      { text: 'La app te avisa cuando hay al menos tres días en cada grupo. Menos que eso no lo compara.' },
    ] },
    { id: 'ensayar', stage: 'Ensaya', title: 'Un experimento contigo', goal: 'Probar un cambio de forma que enseñe algo.', drills: ['ensayo', 'conclusion'], steps: [
      { text: 'Elige un solo cambio: acostarte antes, caminar 20 minutos o no tomar café después de almuerzo.' },
      { text: 'Alterna días con y sin durante dos o tres semanas. Mide siempre a la misma hora.' },
      { text: 'Decide antes de empezar qué diferencia te convencería. Así no moverás la meta después.' },
      { text: 'Aunque el número no cambie, si te sientes mejor, eso también cuenta. Son dos medidas distintas.' },
    ] },
    { id: 'cuidado', stage: 'Ensaya', title: 'Cuándo pedir ayuda', goal: 'Distinguir un mal día de algo que hay que revisar.', drills: ['cuidado'], steps: [
      { text: 'Un día espeso tras dormir mal es normal. Semanas así, no: consulta.' },
      { text: 'Causas frecuentes que se pueden revisar: apnea del sueño, tiroides, anemia, falta de vitamina B12, depresión, ansiedad y efectos de medicinas.' },
      { text: 'Emergencia: confusión repentina, dificultad para hablar, un lado del cuerpo débil, el peor dolor de cabeza de tu vida. No midas: llama.' },
      { text: 'Lleva tu registro a la consulta. Cuándo empezó, qué lo mejora y qué lo empeora vale más que un número.' },
    ] },
    { id: 'todo', stage: 'Todo junto', title: 'NUBE completo', goal: 'Leer tus datos con criterio.', drills: ['dia', 'conclusion', 'compara', 'ensayo', 'cuidado', 'lapsos', 'conclusion', 'mediana'], steps: [
      { text: 'Normal para mí, Umbral, Busca patrones, Ensaya. Es el método científico en pequeño, con una sola persona: tú.' },
      { text: 'Empieza hoy: una medición, la hora a la que la hiciste y cuánto dormiste. Mañana, igual.' },
    ] },
  ],
  note: 'Información general, no diagnóstico. El límite de 355 ms viene de la versión breve de la prueba psicomotora de vigilancia (Basner y colaboradores, 2011), hecha con otros aparatos.',
  after: 'Haz el chequeo a la misma hora cada día y anota sueño y ejercicio. La app comparará tus días cuando haya suficientes.',
  Figure: TableFig,
  make: (kind, rnd) => MAKE[kind](rnd),
}
export default school

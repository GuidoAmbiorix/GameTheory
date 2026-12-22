import type { Drill, Rnd, School } from '@/modules/school/types'
import { card, choice, dec, pct, pick, span, type Card } from '@/modules/school/kit'
import { brier } from '../logic/calibration'
import TableFig from './figs/TableFig.vue'

const HABITS: Card[] = [
  ['Dices 90 % y aciertas 7 de cada 10. ¿Qué ajuste te toca?', ['Bajar: decir cerca de 70 %', 'Subir a 100 %', 'Ninguno'], 0, 'Tu 90 % se comporta como 70 %. Ponle el número que tu historial respalda.'],
  ['¿Cuándo es honesto decir 50 % en una pregunta de sí o no?', ['Cuando no tengo ninguna pista', 'Cuando quiero no equivocarme', 'Nunca'], 0, 'Es la respuesta correcta sin información. Usarlo siempre te deja calibrado, pero no informa nada.'],
  ['Dices «100 % seguro» y fallas una de cada veinte. ¿Qué número era correcto?', ['95 %', '100 %', '80 %'], 0, '19 de 20 es 95 %. El 100 % promete que no fallarás nunca.'],
  ['¿Qué suele mejorar más un pronóstico?', ['Pensar por qué podría estar equivocado', 'Repasar por qué tengo razón', 'Responder más rápido'], 0, 'Buscar el argumento contrario suele frenar el exceso de confianza. Repasar los favorables lo aumenta.'],
  ['¿Qué es más probable: que Ana sea abogada, o que sea abogada y corra maratones?', ['Que sea abogada', 'Abogada y maratonista', 'Igual'], 0, 'Añadir condiciones nunca aumenta la probabilidad, aunque haga la historia más creíble.'],
  ['Acertaste un pronóstico al que dabas 60 %. ¿Demuestra que tenías razón en decir 60?', ['No: hace falta mirar muchos', 'Sí', 'Demuestra que debí decir 100'], 0, 'Un solo caso no mide calibración. Solo se ve agrupando los que recibieron el mismo número.'],
]
const START: Card[] = [
  ['¿Terminará a tiempo la obra de tu vecino? ¿Por dónde empiezas?', ['Cuántas obras parecidas terminan a tiempo', 'Lo motivado que lo ves', 'Su plan detallado'], 0, 'La frecuencia en casos parecidos es el punto de partida. Los detalles ajustan después.'],
  ['Una noticia impactante hace que un riesgo parezca frecuente. ¿Qué haces?', ['Buscar cuántas veces ocurre de verdad', 'Subir mi estimación', 'Ignorar el riesgo'], 0, 'Lo que se recuerda con facilidad parece más común de lo que es.'],
  ['No encuentras datos de casos idénticos. ¿Qué usas?', ['Un grupo más amplio y ajusto', 'Solo mi intuición', '50 % siempre'], 0, 'Una referencia imperfecta es mejor ancla que ninguna.'],
]
const MAKE: Record<string, (rnd: Rnd) => Drill | null> = {
  brier: (rnd) => {
    const c = pick(rnd, [50, 60, 70, 80, 90, 100])
    const ok = rnd() < 0.5
    const v = brier([{ id: '', conf: c, ok }])
    const all = [50, 60, 70, 80, 90, 100].flatMap((x) => [true, false].map((o) => dec(brier([{ id: '', conf: x, ok: o }]))))
    return { kind: 'brier', q: `Dices ${c} % y ${ok ? 'aciertas' : 'fallas'}. ¿Cuántos puntos de error (Brier) te suma?`, ...choice(rnd, dec(v), all), why: `Distancia entre ${dec(c / 100, 1)} y ${ok ? 1 : 0}, al cuadrado: ${dec(Math.abs(c / 100 - (ok ? 1 : 0)), 1)}² = ${dec(v)}. Cuanto menos, mejor.` }
  },
  esperado: (rnd) => {
    const p = pick(rnd, [0.6, 0.7, 0.8])
    const say = pick(rnd, [0.9, 1])
    const e = (s: number) => p * (1 - s) ** 2 + (1 - p) * s ** 2
    return { kind: 'esperado', q: `Aciertas ${pct(p)} de las veces. ¿Qué te deja menos error a la larga?`, ...choice(rnd, `Decir ${pct(p)}`, [`Decir ${pct(say)}`, 'Decir 50 %', `Alternar ${pct(say)} y 50 %`]), why: `Error medio diciendo ${pct(p)}: ${dec(e(p))}. Diciendo ${pct(say)}: ${dec(e(say))}. Diciendo 50 %: 0,25. El Brier premia la honestidad: el mejor número es el que de verdad crees.` }
  },
  tabla: (rnd) => {
    const mode = span(rnd, 0, 2)
    const conf = [60, 70, 80, 90]
    const n = conf.map(() => pick(rnd, [20, 25, 30, 40]))
    const hit = conf.map((c) => (mode === 0 ? c - span(rnd, 12, 20) : mode === 1 ? Math.min(100, c + span(rnd, 9, 14)) : c + span(rnd, -2, 2)))
    return { kind: 'tabla', q: '¿Qué dice esta tabla de quien respondió?', fig: { head: ['Dijo', 'Veces', 'Acertó'], rows: conf.map((c, k) => [`${c} %`, String(n[k]), `${hit[k]} %`]) }, options: ['Exceso de confianza', 'Falta de confianza', 'Bien calibrado'], answer: mode, why: `Cuando dijo 90 % acertó ${hit[3]} %. ${['Promete más de lo que cumple: debe bajar.', 'Sabe más de lo que admite: puede subir.', 'Lo que dice y lo que pasa coinciden: diferencias tan pequeñas son azar normal.'][mode]}` }
  },
  base: (rnd) => {
    const b = pick(rnd, [1, 2, 5, 10])
    const s = pick(rnd, [80, 90, 100])
    const f = pick(rnd, [5, 10, 20])
    const yes = b * s
    const no = (100 - b) * f
    const p = yes / (yes + no)
    return { kind: 'base', q: `De cada 100 personas, ${b} ${b === 1 ? 'tiene' : 'tienen'} una condición. La prueba la detecta el ${s} % de las veces y da falsa alarma en el ${f} % de los sanos. Sale positiva. ¿Probabilidad de tenerla?`, ...choice(rnd, pct(p), [s / 100, 1 - f / 100, b / 100, p + 0.2, Math.abs(p - 0.15)].filter((x) => x < 1 && Math.abs(x - p) > 0.04).map(pct)), why: `De 1000: ${b * 10} la tienen y ${Math.round(yes / 10)} dan positivo. ${1000 - b * 10} no la tienen y ${Math.round(no / 10)} dan positivo. ${Math.round(yes / 10)} de ${Math.round((yes + no) / 10)} = ${pct(p)}.` }
  },
  ajuste: (rnd) => {
    const p = pick(rnd, [20, 30, 40, 50])
    const k = pick(rnd, [2, 3, 4])
    const post = (p * k) / (p * k + 100 - p)
    return { kind: 'ajuste', q: `Partías de ${p} %. Ves una pista que aparece ${k} veces más cuando es cierto que cuando es falso. ¿Dónde quedas?`, ...choice(rnd, pct(post), [Math.min(0.97, (p * k) / 100), p / 100, post + 0.14, post - 0.12, 0.95].filter((x) => Math.abs(x - post) > 0.04).map(pct)), why: `A favor ${p} × ${k} = ${p * k}. En contra ${100 - p}. ${p * k} ÷ ${p * k + 100 - p} = ${pct(post)}. La pista multiplica las opciones a favor, no el porcentaje.` }
  },
  habito: (rnd) => card('habito', rnd, HABITS),
  inicio: (rnd) => card('inicio', rnd, START),
}
const school: School = {
  id: 'calibracion', name: 'Calibración', word: 'BASE',
  lede: 'Estar calibrado es que tu 80 % acierte 8 de cada 10. No exige saber más, sino conocer cuánto sabes.',
  branches: [
    { letter: 'B', name: 'Base', question: '¿Con qué frecuencia pasa esto en general?', ideas: [
      { id: 'fuera', title: 'Empieza por fuera', rule: 'Primero casos parecidos, luego este caso.', why: 'Los detalles de una historia pesan demasiado si no tienes antes una frecuencia de referencia.', module: 'base' },
      { id: 'alarma', title: 'Lo raro sigue siendo raro', rule: 'Prueba positiva de algo raro: aún duda.', why: 'Si casi nadie lo tiene, las falsas alarmas pueden superar a los casos reales.', module: 'base' },
      { id: 'facil', title: 'Fácil de recordar no es frecuente', rule: '¿Dato o recuerdo?', why: 'Lo reciente y lo impactante viene antes a la mente y se confunde con lo común.', module: 'base' },
    ] },
    { letter: 'A', name: 'Ajusta', question: '¿Qué pistas tengo y cuánto pesan?', ideas: [
      { id: 'peso', title: 'Cuánto distingue', rule: '¿Aparece más si es cierto que si es falso?', why: 'Una pista igual de común en ambos casos no debe mover tu número.', module: 'pistas' },
      { id: 'contra', title: 'Un argumento en contra', rule: '¿Por qué podría equivocarme?', why: 'Buscarlo a propósito es una de las formas más simples de reducir el exceso de confianza.', module: 'habitos' },
      { id: 'detalle', title: 'Más detalle, menos probable', rule: 'A y B nunca gana a A.', why: 'Una historia rica convence más y ocurre menos.', module: 'habitos' },
    ] },
    { letter: 'S', name: 'Sitúa', question: '¿Qué número lo dice con honestidad?', ideas: [
      { id: 'numero', title: 'Usa todos los números', rule: 'Entre «ni idea» y «seguro» hay grados.', why: 'Decir solo 50 y 100 desperdicia lo que sabes a medias, que es casi todo.', module: 'numeros' },
      { id: 'cien', title: 'El 100 % promete demasiado', rule: 'Guárdalo para lo que apostarías todo.', why: 'Un fallo a 100 % cuesta 1 punto, cuatro veces más que un fallo a 50 %.', module: 'brier' },
      { id: 'apuesta', title: 'Prueba de la apuesta', rule: '¿Prefiero esto o una bolsa con 8 de 10 bolas ganadoras?', why: 'Si prefieres la bolsa, tu seguridad está por debajo de 80 %. Cambia la bolsa hasta que te dé igual: ese es tu número.', module: 'numeros' },
    ] },
    { letter: 'E', name: 'Evalúa', question: '¿Qué dice mi historial?', ideas: [
      { id: 'brier', title: 'El error al cuadrado', rule: 'Fallar muy seguro duele mucho más.', why: 'El Brier castiga la distancia entre lo que dijiste y lo que pasó. Decir lo que de verdad crees es lo que menos castiga.', module: 'brier' },
      { id: 'grupos', title: 'Mira grupos, no casos', rule: 'Junta todos tus 80 % y cuenta.', why: 'Un acierto suelto no prueba nada. Treinta sí empiezan a decir algo.', module: 'historial' },
      { id: 'corrige', title: 'Corrige con tu dato', rule: 'Mi 90 acierta 75: diré 75.', why: 'Tu historial es la mejor referencia sobre ti.', module: 'historial' },
    ] },
  ],
  decide: { title: 'De la duda al número', lede: 'Cuatro pasos para cada pregunta.', rungs: [
    { q: '¿Qué pasa normalmente?', a: 'Primer número.' },
    { q: '¿Qué sé de este caso?', a: 'Muévelo según cuánto distinga la pista.' },
    { q: '¿Por qué podría fallar?', a: 'Vuelve a moverlo.' },
    { q: '¿Lo apostaría?', a: 'Si no, baja.' },
  ] },
  modules: [
    { id: 'numeros', stage: 'Desde cero', title: 'Seguridad en números', goal: 'Entender qué significa decir 70 %.', drills: ['habito'], steps: [
      { text: 'Decir 70 % es una promesa sobre muchas veces: de cada diez cosas a las que doy 70 %, unas siete serán ciertas.' },
      { text: 'En preguntas de sí o no, 50 % es «ni idea». Por debajo de 50 % estarías diciendo que lo contrario es más probable.' },
      { text: 'Para encontrar tu número: una bolsa con 7 bolas ganadoras de 10, o ganar si tu respuesta es cierta. ¿Cuál prefieres?' },
      { text: 'Si prefieres tu respuesta, estás por encima de 70 %. Si prefieres la bolsa, por debajo. Ajusta la bolsa hasta que te dé igual.' },
    ] },
    { id: 'brier', stage: 'Evalúa', title: 'El precio de fallar', goal: 'Calcular el Brier y ver por qué premia la honestidad.', drills: ['brier', 'esperado'], steps: [
      { text: 'Pasa tu seguridad a decimal. Si acertaste, réstala de 1. Si fallaste, de 0. Eleva al cuadrado.' },
      { text: '80 % y aciertas: 0,2² = 0,04. 80 % y fallas: 0,8² = 0,64.' },
      { text: 'Fallar con 100 % cuesta 1. Con 60 %, 0,36. La seguridad falsa sale muy cara.' },
      { text: 'Decir siempre 50 % da 0,25 siempre. Ese es el listón: por debajo, tus números informan.' },
      { text: 'No se puede engañar: si crees 70 %, decir 70 % es lo que menos error te da en promedio.' },
    ] },
    { id: 'base', stage: 'Base', title: 'Empezar por fuera', goal: 'Usar la frecuencia general como ancla.', drills: ['base', 'inicio'], steps: [
      { text: 'Antes de los detalles: ¿en cuántos casos parecidos ocurre? Ese número es tu ancla.' },
      { text: 'Una condición afecta a 1 de cada 100. La prueba acierta 90 % de los enfermos y da falsa alarma al 10 % de los sanos.' },
      { text: 'De 1000 personas, 10 la tienen: 9 dan positivo. 990 no: 99 dan positivo. De 108 positivos, 9 son reales: 8 %.' },
      { text: 'Pensar en personas en vez de porcentajes hace que la cuenta se vea sola.' },
      { text: 'Es un ejercicio de cálculo. Con una prueba médica tuya, la frecuencia que cuenta depende de tus síntomas: pregúntale a quien te atiende.' },
    ] },
    { id: 'pistas', stage: 'Ajusta', title: 'Cuánto pesa una pista', goal: 'Mover el número lo justo.', drills: ['ajuste'], steps: [
      { text: 'Pregunta de una pista: ¿cuántas veces más la vería si es cierto que si es falso?' },
      { text: 'Partes de 30 %: 30 a favor y 70 en contra. La pista es tres veces más común si es cierto: 90 a favor, 70 en contra.' },
      { text: '90 ÷ 160 = 56 %. Subiste mucho, pero no a «seguro».' },
      { text: 'Varias pistas se multiplican solo si son independientes. Tres amigos que leyeron la misma noticia son una pista.' },
    ] },
    { id: 'habitos', stage: 'Ajusta', title: 'Frenar el exceso', goal: 'Detectar las trampas más comunes.', drills: ['habito', 'inicio'], steps: [
      { text: 'Al terminar de decidir, escribe una razón por la que estarías equivocado. Una basta para que muchos números bajen.' },
      { text: 'Desconfía de las historias redondas. Cada detalle añadido solo puede hacerla menos probable.' },
      { text: 'Reconocer algo no es saberlo. «Me suena» merece 60 %, no 90 %.' },
    ] },
    { id: 'historial', stage: 'Evalúa', title: 'Leer tu historial', goal: 'Diagnosticarte y corregir.', drills: ['tabla'], steps: [
      { text: 'Agrupa tus respuestas por el número que dijiste y cuenta aciertos en cada grupo.', fig: { head: ['Dijo', 'Veces', 'Acertó'], rows: [['60 %', '30', '58 %'], ['80 %', '30', '67 %'], ['100 %', '20', '85 %']] } },
      { text: 'Aquí el 80 % acierta 67 y el 100 % acierta 85. Exceso de confianza, sobre todo arriba.', fig: { head: ['Dijo', 'Veces', 'Acertó'], rows: [['60 %', '30', '58 %'], ['80 %', '30', '67 %'], ['100 %', '20', '85 %']] } },
      { text: 'Corrección directa: cuando sientas 100, di 85. Cuando sientas 80, di 67.' },
      { text: 'Con menos de unas veinte respuestas por grupo, la diferencia puede ser puro azar. Sigue sumando.' },
    ] },
    { id: 'todo', stage: 'Todo junto', title: 'BASE completo', goal: 'Pasar de la duda al número con soltura.', drills: ['base', 'ajuste', 'esperado', 'tabla', 'habito', 'brier', 'inicio', 'ajuste'], steps: [
      { text: 'Base, Ajusta, Sitúa, Evalúa. Los tres primeros antes de responder; el cuarto, cada semana.' },
      { text: 'Hazlo con tu vida: escribe hoy tres pronósticos con su número y fecha. Revisarlos enseña más que cualquier ejercicio.' },
    ] },
  ],
  note: 'Los cálculos son exactos. Un entrenamiento breve en pronóstico probabilístico mejoró predicciones reales en estudios con voluntarios; este curso no es aquel entrenamiento.',
  after: 'En el juego, asigna el número antes de pulsar y busca un argumento en contra. Luego mira tu tabla, no tus aciertos sueltos.',
  Figure: TableFig,
  make: (kind, rnd) => MAKE[kind](rnd),
}
export default school

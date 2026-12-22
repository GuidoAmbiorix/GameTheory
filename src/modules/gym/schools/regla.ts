import type { Drill, Rnd, School } from '@/modules/school/types'
import { card, choice, int, list, mix, numbers, pick, span, type Card } from '@/modules/school/kit'
import { RULES, consistent, type HiddenRule, type Trial, type Triple } from '../logic/rules246'
import TableFig from './figs/TableFig.vue'

const triple = (rnd: Rnd): Triple => {
  const a = span(rnd, -2, 9)
  const k = int(rnd, 5)
  if (k === 0) return [a, a + 2, a + 4]
  if (k === 1) { const d = span(rnd, 1, 4); return [a, a + d, a + 2 * d] }
  if (k === 2) return [a, a + span(rnd, 1, 4), a + span(rnd, 5, 9)]
  if (k === 3) return [a + 6, a + 3, a]
  return [span(rnd, -2, 12), span(rnd, -2, 12), span(rnd, -2, 12)]
}
const say = (t: Triple) => t.join(', ').replace(/-/g, '−')
const low = (r: HiddenRule) => r.text[0].toLowerCase() + r.text.slice(1)
const rows = (xs: Trial[]) => ({ head: ['Probaste', 'Respuesta'], rows: xs.map((x) => [say(x.t), x.ok ? 'sí cumple' : 'no cumple']) })
const history = (rule: HiddenRule, n: number, rnd: Rnd): Trial[] => [{ t: [2, 4, 6] as Triple, ok: true }, ...Array.from({ length: n }, () => { const t = triple(rnd); return { t, ok: rule.test(t) } })]
const START_RULES = RULES.filter((r) => r.test([2, 4, 6]))

const THEORY: Card[] = [
  ['Crees que la regla es «suben de dos en dos». ¿Qué prueba puede tumbar tu idea?', ['1, 2, 3', '8, 10, 12', '20, 22, 24'], 0, 'Las otras dos cumplen tu idea: un «sí» no la distingue de «van en aumento». Si 1, 2, 3 también cumple, tu idea cae.'],
  ['Hiciste cinco pruebas y todas dieron «sí». ¿Qué tan seguro debes estar?', ['Poco, si todas encajaban en tu idea', 'Mucho: cinco de cinco', 'Totalmente'], 0, 'Cinco confirmaciones del mismo tipo valen casi como una. Lo que informa es una prueba que podía salir mal.'],
  ['¿Qué resultado te enseña más?', ['Uno que no esperabas', 'Uno que ya esperabas', 'Los dos igual'], 0, 'Cuanto más sorprendente, más ideas elimina.'],
  ['Una respuesta contradice tu regla favorita. ¿Qué haces?', ['La descarto y miro cuáles siguen vivas', 'Repito hasta que salga bien', 'Añado una excepción'], 0, 'Aquí las respuestas no fallan: una contradicción basta. Las excepciones a medida salvan cualquier idea y no explican nada.'],
  ['Quieres saber si un producto mejora las ventas. ¿Qué dato lo pone a prueba?', ['Las ventas de quienes no lo usaron', 'Más clientes contentos', 'Los casos de éxito'], 0, 'Si sin el producto también subieron, tu explicación no hace falta. Los casos de éxito solo confirman.'],
  ['Dos reglas distintas explican todo lo visto. ¿Qué prueba sirve?', ['Una en la que predigan cosas distintas', 'Una en la que coincidan', 'Repetir la primera'], 0, 'Si ambas predicen lo mismo, el resultado no puede separarlas.'],
]
const MAKE: Record<string, (rnd: Rnd) => Drill | null> = {
  cumple: (rnd) => {
    const r = pick(rnd, RULES)
    const want = rnd() < 0.5
    const t = triple(rnd)
    if (r.test(t) !== want) return null
    return { kind: 'cumple', q: `Regla: ${low(r)}. ¿La cumple esta terna?`, fig: { chips: t.map((x) => String(x).replace('-', '−')) }, options: ['Sí', 'No'], answer: want ? 0 : 1, why: `${say(t)} ${want ? 'cumple' : 'no cumple'}: ${low(r)}. La suma es ${String(t[0] + t[1] + t[2]).replace('-', '−')}.` }
  },
  cae: (rnd) => {
    const rule = pick(rnd, START_RULES)
    const h = history(rule, span(rnd, 1, 3), rnd)
    const alive = consistent(h)
    const dead = START_RULES.filter((r) => !alive.includes(r))
    if (!dead.length || alive.length < 3) return null
    const d = pick(rnd, dead)
    const x = h.find((y) => d.test(y.t) !== y.ok)!
    return { kind: 'cae', q: '¿Cuál de estas reglas ya quedó descartada?', fig: rows(h), ...choice(rnd, d.text, alive.map((r) => r.text)), why: `Según «${low(d)}», ${say(x.t)} ${x.ok ? 'no debería cumplir, y cumple' : 'debería cumplir, y no cumple'}. Las otras siguen siendo posibles.` }
  },
  vivas: (rnd) => {
    const rule = pick(rnd, START_RULES)
    const pool = mix(rnd, START_RULES).slice(0, 5)
    const h = history(rule, 2, rnd)
    const alive = consistent(h, pool)
    return { kind: 'vivas', q: `De estas cinco reglas, ¿cuántas siguen siendo posibles? ${pool.map((r, i) => `${i + 1}) ${low(r)}`).join('; ')}.`, fig: rows(h), ...numbers(rnd, alive.length, 1, 0, 5), why: alive.length ? `Siguen vivas: ${list(alive.map(low))}.` : 'Ninguna encaja con todo: la regla sería otra.' }
  },
  separa: (rnd) => {
    const [a, b] = mix(rnd, START_RULES)
    const ts = Array.from({ length: 60 }, () => triple(rnd)).filter((t, i, xs) => xs.findIndex((y) => y.join() === t.join()) === i)
    const good = ts.find((t) => a.test(t) !== b.test(t))
    const bad = ts.filter((t) => a.test(t) === b.test(t))
    if (!good || bad.length < 3) return null
    return { kind: 'separa', q: `Dudas entre dos reglas: «${low(a)}» y «${low(b)}». ¿Qué terna las distingue?`, ...choice(rnd, say(good), bad.slice(0, 3).map(say)), why: `${say(good)} cumple solo la ${a.test(good) ? 'primera' : 'segunda'}. En las demás, las dos reglas dan la misma respuesta: no aprenderías nada.` }
  },
  mejor: (rnd) => {
    const pool = mix(rnd, START_RULES).slice(0, 6)
    const ts = Array.from({ length: 40 }, () => triple(rnd)).filter((t, i, xs) => xs.findIndex((y) => y.join() === t.join()) === i)
    const split = (t: Triple) => { const y = pool.filter((r) => r.test(t)).length; return Math.min(y, 6 - y) }
    const good = ts.find((t) => split(t) === 3)
    const bad = ts.filter((t) => split(t) <= 1)
    if (!good || bad.length < 3) return null
    return { kind: 'mejor', q: `Seis reglas posibles: ${list(pool.map(low))}. ¿Qué terna elimina más, salga lo que salga?`, ...choice(rnd, say(good), bad.slice(0, 3).map(say)), why: `Con ${say(good)}, tres reglas dicen sí y tres dicen no: eliminas tres pase lo que pase. Las otras pueden dejarte con cinco o seis.` }
  },
  teoria: (rnd) => card('teoria', rnd, THEORY),
}
const school: School = {
  id: 'regla', name: 'Regla oculta', word: 'NIEGA',
  lede: 'Tendemos a buscar pruebas de que tenemos razón. NIEGA entrena lo contrario: diseñar la prueba que puede demostrar que te equivocas.',
  branches: [
    { letter: 'N', name: 'Nombra', question: '¿Cuál es exactamente mi idea?', ideas: [
      { id: 'escribe', title: 'Dila completa', rule: 'Una frase que pueda ser falsa.', why: '«Algo con pares» no se puede comprobar. «Los tres son pares» sí.', module: 'reglas' },
      { id: 'predice', title: 'Qué predice', rule: 'Antes de probar, di qué saldrá.', why: 'Si no predices nada, cualquier resultado te parecerá normal.', module: 'reglas' },
    ] },
    { letter: 'I', name: 'Imagina otras', question: '¿Qué más explicaría lo mismo?', ideas: [
      { id: 'otras', title: 'Siempre hay más de una', rule: 'Tres explicaciones antes de probar.', why: '2, 4, 6 encaja con muchas reglas. Con una sola en mente, solo buscarás confirmarla.', module: 'alternativas' },
      { id: 'amplia', title: 'Prueba una más general', rule: '¿Y si basta con menos?', why: 'La regla real suele ser más amplia que la primera que se te ocurre.', module: 'alternativas' },
    ] },
    { letter: 'E', name: 'Escoge', question: '¿Qué prueba separa esas ideas?', ideas: [
      { id: 'separa', title: 'Que predigan distinto', rule: 'Misma predicción, prueba inútil.', why: 'Solo aprendes cuando el resultado puede dar la razón a una y quitársela a otra.', module: 'separar' },
      { id: 'mitad', title: 'Parte en dos', rule: 'Mitad dirá sí, mitad dirá no.', why: 'Así eliminas la mitad pase lo que pase. Con pocas pruebas, es el método que más rinde.', module: 'mitades' },
      { id: 'no', title: 'Busca el «no»', rule: 'Prueba lo que tu idea prohíbe.', why: 'Si algo prohibido sale «sí», tu idea cae de inmediato. Es la prueba que casi nadie hace.', module: 'refutar' },
    ] },
    { letter: 'G', name: 'Guarda', question: '¿Qué reglas siguen vivas?', ideas: [
      { id: 'lista', title: 'Lleva la lista', rule: 'Tras cada respuesta, tacha.', why: 'Sin lista, vuelves a tu favorita aunque ya esté descartada.', module: 'tachar' },
      { id: 'basta', title: 'Una contradicción basta', rule: 'Un fallo tumba la regla.', why: 'Mil casos a favor no la prueban; uno en contra la elimina, siempre que el dato sea fiable.', module: 'tachar' },
    ] },
    { letter: 'A', name: 'Afirma', question: '¿Cuánta seguridad me gané?', ideas: [
      { id: 'pocas', title: 'Seguro según lo que queda', rule: 'Una viva: afirmo. Varias: sigo.', why: 'La confianza depende de cuántas alternativas eliminaste, no de cuántos «sí» juntaste.', module: 'afirmar' },
      { id: 'vida', title: 'Fuera del juego hay ruido', rule: 'Datos dudosos: baja, no elimines.', why: 'En la vida real una observación puede estar mal. Una contradicción reduce la confianza y pide repetir.', module: 'afirmar' },
      { id: 'costo', title: 'Cuándo parar', rule: 'Otra prueba, ¿cambiaría lo que haré?', why: 'Si ningún resultado cambia la decisión, la prueba no vale su costo.', module: 'afirmar' },
    ] },
  ],
  decide: { title: 'El ciclo de una buena prueba', lede: 'Se repite hasta que quede una.', rungs: [
    { q: 'Di tu idea.', a: 'Completa y comprobable.' },
    { q: 'Di dos rivales.', a: 'Que expliquen lo mismo.' },
    { q: 'Busca dónde discrepan.', a: 'Esa es la prueba.' },
    { q: 'Tacha las que fallen.', a: 'Aunque sea la tuya.' },
    { q: '¿Queda una?', a: 'Afírmala. Si no, repite.' },
  ] },
  modules: [
    { id: 'reglas', stage: 'Desde cero', title: 'Qué es una regla', goal: 'Comprobar si una terna cumple.', drills: ['cumple'], steps: [
      { text: 'Hay una regla secreta sobre tres números. Sabes que 2, 4, 6 la cumple. Puedes proponer ternas y te dicen sí o no.', fig: rows([{ t: [2, 4, 6], ok: true }]) },
      { text: 'Una regla dice sí o no a cualquier terna, sin excepciones. «Los tres son pares»: 8, 2, 4 cumple; 2, 3, 4, no.' },
      { text: 'El orden importa en algunas y en otras no. «Van en aumento» distingue 1, 2, 3 de 3, 2, 1. «La suma es par», no.' },
      { text: 'Antes de cada prueba, di en voz baja qué respuesta esperas. Eso convierte una prueba en una apuesta.' },
    ] },
    { id: 'alternativas', stage: 'Imagina otras', title: 'Más de una explicación', goal: 'No enamorarte de la primera.', drills: ['vivas'], steps: [
      { text: '2, 4, 6. ¿Pares? ¿De dos en dos? ¿En aumento? ¿Distintos? ¿Positivos? ¿Suma mayor que 10? Todas encajan.', fig: rows([{ t: [2, 4, 6], ok: true }]) },
      { text: 'La mayoría piensa en una y prueba 8, 10, 12. Sale sí, y cree haber acertado. Pero ese sí vale para todas las anteriores.' },
      { text: 'Oblígate a escribir tres. La tercera suele ser la interesante, porque ya no es la obvia.' },
    ] },
    { id: 'tachar', stage: 'Guarda', title: 'Tachar', goal: 'Saber qué quedó descartado.', drills: ['cae', 'vivas'], steps: [
      { text: 'Cada respuesta elimina las reglas que predecían lo contrario.', fig: rows([{ t: [2, 4, 6], ok: true }, { t: [1, 2, 3], ok: true }]) },
      { text: '1, 2, 3 cumple. Cae «los tres son pares», cae «de dos en dos» y cae «la suma es mayor que 10».', fig: rows([{ t: [2, 4, 6], ok: true }, { t: [1, 2, 3], ok: true }]) },
      { text: 'Un «no» también tacha: elimina todas las que habrían dicho sí.', fig: rows([{ t: [2, 4, 6], ok: true }, { t: [6, 4, 2], ok: false }]) },
      { text: '6, 4, 2 no cumple: caen, entre otras, «pares», «distintos», «positivos» y «suma par». El orden importa.' },
    ] },
    { id: 'separar', stage: 'Escoge', title: 'Pruebas que separan', goal: 'Elegir ternas donde las ideas discrepen.', drills: ['separa'], steps: [
      { text: 'Dudas entre «pares» y «en aumento». Prueba 4, 8, 10: ambas dicen sí. No aprendes nada.' },
      { text: 'Prueba 1, 5, 9: «pares» dice no; «en aumento» dice sí. Salga lo que salga, una cae.' },
      { text: 'La pregunta que hay que hacerse siempre: ¿qué diría cada idea aquí? Si dicen lo mismo, cambia la prueba.' },
    ] },
    { id: 'refutar', stage: 'Escoge', title: 'Buscar el «no»', goal: 'Atacar tu propia idea.', drills: ['teoria', 'separa'], steps: [
      { text: 'Si tu idea es «de dos en dos», prueba algo que no lo sea. Si te dicen que sí cumple, te ahorraste muchas pruebas inútiles.' },
      { text: 'Cuesta porque se siente como querer perder. En realidad es la forma más rápida de acertar.' },
      { text: 'Fuera del juego: para probar que un método funciona, mira dónde no se usó. Para probar que alguien miente, busca lo que sería cierto si dijera la verdad.' },
    ] },
    { id: 'mitades', stage: 'Escoge', title: 'Partir en dos', goal: 'Sacar el máximo de cada prueba.', drills: ['mejor'], steps: [
      { text: 'Tienes ocho reglas posibles. Una prueba en la que cuatro digan sí y cuatro no deja cuatro, seguro.' },
      { text: 'Luego dos, luego una. Tres pruebas bastan para ocho; cuatro, para dieciséis.' },
      { text: 'Una prueba arriesgada, siete contra una, casi siempre elimina solo una. Úsala si sospechas mucho de esa una.' },
    ] },
    { id: 'afirmar', stage: 'Afirma', title: 'Cuándo afirmar', goal: 'Medir tu seguridad por lo eliminado.', drills: ['teoria', 'vivas'], steps: [
      { text: 'Cuenta las que quedan vivas. Una: afirma. Tres: a ciegas acertarías una de cada tres.' },
      { text: 'También puede ser una regla que no está en tu lista. Deja siempre un poco de duda para eso.' },
      { text: 'En la vida las respuestas traen ruido. Una contradicción no elimina: baja la confianza y pide repetir.' },
      { text: 'Y no hace falta certeza para actuar. Para cuando ninguna prueba más cambiaría tu decisión.' },
    ] },
    { id: 'todo', stage: 'Todo junto', title: 'NIEGA completo', goal: 'Encadenar el ciclo entero.', drills: ['cae', 'separa', 'vivas', 'mejor', 'teoria', 'separa', 'cae', 'mejor'], steps: [
      { text: 'Nombra, Imagina otras, Escoge, Guarda, Afirma. Con pocas pruebas, cada una debe trabajar.' },
      { text: 'Úsalo hoy mismo con una creencia tuya: ¿qué tendría que ver para cambiar de opinión? Si no hay nada, no es una conclusión, es una preferencia.' },
    ] },
  ],
  note: 'La tarea 2-4-6 es de Peter Wason (1960). Los ejercicios se corrigen revisando todas las reglas del juego, no por opinión.',
  after: 'En el juego, no propongas una terna sin decir antes qué esperas y qué regla caería. Tres estrellas significa dejar una sola en pie.',
  Figure: TableFig,
  make: (kind, rnd) => MAKE[kind](rnd),
}
export default school

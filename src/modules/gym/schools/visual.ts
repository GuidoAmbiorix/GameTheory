import type { Drill, Rnd, School } from '@/modules/school/types'
import { card, choice, int, mix, pick, type Card } from '@/modules/school/kit'
import FlashFig from './figs/FlashFig.vue'

const DIR = ['derecha', 'abajo a la derecha', 'abajo', 'abajo a la izquierda', 'izquierda', 'arriba a la izquierda', 'arriba', 'arriba a la derecha']
const PIECE = ['caballo', 'torre']
const noise = (rnd: Rnd, n: number, target: number) => mix(rnd, Array.from({ length: 24 }, (_, i) => i).filter((i) => i !== 16 + target)).slice(0, n)
const near = (t: number) => [(t + 1) % 8, (t + 7) % 8, (t + 4) % 8, (t + 2) % 8]

const both = (kind: string, ms: number, n: number) => (rnd: Rnd): Drill => {
  const c = int(rnd, 2) as 0 | 1
  const t = int(rnd, 8)
  const say = (x: number, y: number) => `${PIECE[x]}, ${DIR[y]}`
  return { kind, q: 'Mira el centro. ¿Qué pieza y dónde estaba el círculo?', flash: ms, fig: { center: c, target: t, noise: noise(rnd, n, t) }, ...choice(rnd, say(c, t), [say(1 - c, t), say(c, pick(rnd, near(t))), say(1 - c, pick(rnd, near(t)))]), why: `Era ${say(c, t)}. Duró ${ms} ms${n ? `, con ${n} distractores` : ''}.` }
}
const TIPS: Card[] = [
  ['¿Dónde van los ojos durante el destello?', ['Quietos en el centro', 'Buscando el círculo', 'Al borde donde salió antes'], 0, 'Un movimiento de ojos tarda unos 200 ms en empezar: llegarías tarde y perderías el centro.'],
  ['Fallas tres seguidas. ¿Qué te conviene?', ['Parar un momento y volver más lento', 'Ir más deprisa', 'Mirar más al borde'], 0, 'El cansancio visual se nota primero en los errores. Unos segundos lejos de la pantalla ayudan más que insistir.'],
  ['Aciertas el círculo, pero fallas la pieza. ¿Qué indica?', ['Que repartiste mal: descuidaste el centro', 'Que ves mal de cerca', 'Que fue mala suerte'], 0, 'El ejercicio pide las dos cosas a la vez. Cambiar una por otra no cuenta como mejora.'],
  ['Hoy te sale peor que ayer. ¿Qué concluyes?', ['Poco: hay que mirar varios días', 'Que empeoré', 'Que el ejercicio no sirve'], 0, 'Sueño, hora, brillo y pantalla cambian el resultado. Compara promedios de varias sesiones.'],
  ['Mejoras mucho en este ejercicio. ¿Qué puedes afirmar?', ['Que mejoré en esto', 'Que conduzco mejor', 'Que tengo más memoria'], 0, 'La práctica mejora sobre todo la tarea practicada. Llevarlo a la vida diaria es otra afirmación y necesita su propia prueba.'],
]
const MAKE: Record<string, (rnd: Rnd) => Drill | null> = {
  centro: (rnd) => { const c = int(rnd, 2) as 0 | 1; return { kind: 'centro', q: 'Mira la cruz del centro. ¿Qué pieza aparece?', flash: 250, fig: { center: c }, options: ['Caballo', 'Torre'], answer: c, why: `Era ${PIECE[c]}. Con la mirada fija, el centro se ve con todo detalle.` } },
  borde: (rnd) => { const t = int(rnd, 8); return { kind: 'borde', q: 'Mira la cruz sin mover los ojos. ¿Dónde estaba el círculo?', flash: 250, fig: { target: t }, ...choice(rnd, DIR[t], near(t).map((x) => DIR[x])), why: `Estaba ${DIR[t].startsWith('a') ? '' : 'a la '}${DIR[t]}. Se nota sin mirarlo directamente.` } },
  ambos: both('ambos', 350, 0),
  ruido: both('ruido', 350, 8),
  corto: both('corto', 180, 0),
  duro: both('duro', 180, 12),
  consejo: (rnd) => card('consejo', rnd, TIPS),
}
const school: School = {
  id: 'visual', name: 'Campo visual', word: 'MIRA',
  lede: 'Ver más sin mover los ojos. Se construye por capas: primero el centro, luego el borde, después los dos a la vez, con ruido y en menos tiempo.',
  branches: [
    { letter: 'M', name: 'Mirada quieta', question: '¿Tengo los ojos en el centro?', ideas: [
      { id: 'fija', title: 'Ojos en la cruz', rule: 'No persigas el círculo.', why: 'Mover los ojos tarda más que el destello. Para cuando llegas, ya no hay nada.', module: 'centro' },
      { id: 'detalle', title: 'El detalle vive en el centro', rule: 'La pieza se reconoce, el círculo se nota.', why: 'La zona central de la retina ve con más resolución. Por eso la tarea difícil de forma va ahí.', module: 'centro' },
      { id: 'postura', title: 'Siempre igual', rule: 'Misma distancia, mismo brillo.', why: 'Si cambias la distancia, cambias el tamaño de todo. No podrías comparar un día con otro.', module: 'habito' },
    ] },
    { letter: 'I', name: 'Imagen entera', question: '¿Abarco también el borde?', ideas: [
      { id: 'abre', title: 'Abre la atención', rule: 'Ojos quietos, atención ancha.', why: 'La atención puede extenderse sin que se mueva la mirada. Es justo lo que practicas.', module: 'borde' },
      { id: 'reparte', title: 'Las dos cosas a la vez', rule: 'Acertar una y perder otra no vale.', why: 'Si solo atiendes a un lado, el otro cae. El reparto es el ejercicio.', module: 'ambos' },
      { id: 'salta', title: 'Busca lo distinto', rule: 'Color y forma llenos entre marcos vacíos.', why: 'Lo que difiere en algo simple destaca sin tener que revisar elemento por elemento.', module: 'ruido' },
    ] },
    { letter: 'R', name: 'Retén', question: '¿Puedo decirlo antes de que se borre?', ideas: [
      { id: 'nombra', title: 'Ponle palabras', rule: '«Torre, arriba derecha». Ya.', why: 'La imagen se desvanece en una fracción de segundo. Dos palabras aguantan mucho más.', module: 'ambos' },
      { id: 'orden', title: 'Siempre en el mismo orden', rule: 'Primero pieza, después lugar.', why: 'Un orden fijo ahorra decidir qué recordar primero.', module: 'ambos' },
      { id: 'primera', title: 'Confía en la primera impresión', rule: 'Responde sin reconstruir.', why: 'Darle vueltas no añade información: el destello ya terminó.', module: 'velocidad' },
    ] },
    { letter: 'A', name: 'Ajusta el ritmo', question: '¿Voy a la velocidad que me toca?', ideas: [
      { id: 'capas', title: 'Una dificultad cada vez', rule: 'Primero preciso, luego rápido.', why: 'Si subes ruido y velocidad juntos, no sabrás qué te frena.', module: 'velocidad' },
      { id: 'pausa', title: 'Para antes de cansarte', rule: 'Errores seguidos: descanso.', why: 'Practicar agotado entrena poco y desanima.', module: 'habito' },
      { id: 'promesa', title: 'Qué puedes esperar', rule: 'Mejora aquí; fuera, está por ver.', why: 'Hay estudios prometedores con programas largos en mayores de 65, pero este ejercicio no se ha probado por separado.', module: 'habito' },
    ] },
  ],
  decide: { title: 'Antes de cada destello', lede: 'Cuatro gestos, dos segundos.', rungs: [
    { q: 'Ojos en la cruz.', a: 'Y parpadea antes, no durante.' },
    { q: 'Abre la atención al borde.', a: 'Sin mover la mirada.' },
    { q: 'Nombra pieza y lugar.', a: 'En ese orden.' },
    { q: 'Responde y suelta.', a: 'El siguiente no depende de este.' },
  ] },
  modules: [
    { id: 'centro', stage: 'Mirada quieta', title: 'El centro', goal: 'Reconocer la pieza sin mover los ojos.', drills: ['centro'], steps: [
      { text: 'Aviso: aquí hay destellos breves, uno cada vez y solo cuando pulsas «Mostrar». Si tienes epilepsia fotosensible o te molestan, no hagas esta escuela.' },
      { text: 'En el centro aparecerá un caballo o una torre. Este es el caballo.', fig: { center: 0 } },
      { text: 'Y esta, la torre: base recta y almenas arriba.', fig: { center: 1 } },
      { text: 'Fija la vista donde estará la cruz antes de pulsar. No esperes a que aparezca para mirar.' },
    ] },
    { id: 'borde', stage: 'Imagen entera', title: 'El borde', goal: 'Notar dónde aparece algo sin mirarlo.', drills: ['borde'], steps: [
      { text: 'Ahora el círculo dorado sale en una de ocho direcciones. Mantén los ojos en la cruz.', fig: { target: 7 } },
      { text: 'Este está arriba a la derecha. Compruébalo mirando solo la cruz: lo notas igual.', fig: { target: 7 } },
      { text: 'La tentación es saltar con los ojos hacia él. Resístela: en el siguiente paso el centro también contará.' },
    ] },
    { id: 'ambos', stage: 'Retén', title: 'Las dos cosas', goal: 'Repartir la atención sin descuidar ninguna.', drills: ['ambos'], steps: [
      { text: 'Pieza en el centro y círculo en el borde, a la vez.', fig: { center: 1, target: 4 } },
      { text: 'Di dos palabras en tu cabeza en cuanto se apague: «torre, izquierda».', fig: { center: 1, target: 4 } },
      { text: 'Si fallas siempre lo mismo, pieza o lugar, ya sabes hacia dónde mover un poco de atención.' },
    ] },
    { id: 'ruido', stage: 'Imagen entera', title: 'Con distractores', goal: 'Encontrar lo distinto entre lo parecido.', drills: ['ruido'], steps: [
      { text: 'Aparecen rombos vacíos. No hay que contarlos ni revisarlos.', fig: { center: 0, target: 2, noise: [1, 4, 9, 14, 17, 19, 21, 23] } },
      { text: 'El círculo es lo único dorado y lleno. Deja que destaque en lugar de buscarlo.', fig: { center: 0, target: 2, noise: [1, 4, 9, 14, 17, 19, 21, 23] } },
      { text: 'Si los rombos te atrapan, estás revisando uno a uno. Vuelve a la mirada quieta.' },
    ] },
    { id: 'velocidad', stage: 'Ajusta el ritmo', title: 'Menos tiempo', goal: 'Mantener la precisión al acortar.', drills: ['corto', 'ambos'], steps: [
      { text: 'La mitad de duración: 180 ms. Es menos de lo que tardas en mover los ojos.' },
      { text: 'La primera impresión suele ser todo lo que hay. Responde sin intentar volver a ver la imagen.' },
      { text: 'En el juego la duración se ajusta sola hasta que aciertas unas 7 de cada 10. Fallar algunas es lo previsto.' },
    ] },
    { id: 'habito', stage: 'Ajusta el ritmo', title: 'Practicar bien', goal: 'Medirte con justicia y no esperar milagros.', drills: ['consejo'], steps: [
      { text: 'Misma distancia, mismo brillo, misma pantalla. La duración real también depende del aparato.' },
      { text: 'Sesiones cortas. Cuando los errores se encadenan, descansa.' },
      { text: 'Un estudio grande, llamado ACTIVE, entrenó a mayores de 65 con un programa parecido y encontró efectos duraderos en esa habilidad. Este ejercicio no es aquel programa.' },
    ] },
    { id: 'todo', stage: 'Todo junto', title: 'MIRA completo', goal: 'Centro, borde, ruido y poco tiempo.', drills: ['duro', 'ruido', 'corto', 'duro'], steps: [
      { text: 'Doce distractores y 180 ms. Es parecido a los niveles medios del juego.', fig: { center: 1, target: 5, noise: [0, 2, 5, 8, 11, 13, 15, 16, 18, 20, 22, 23] } },
      { text: 'Mirada quieta, Imagen entera, Retén, Ajusta el ritmo. Si algo falla, vuelve a la capa anterior.' },
    ] },
  ],
  note: 'Las duraciones son aproximadas: dependen de tu pantalla. Los consejos siguen lo que se sabe de atención visual; este ejercicio concreto no se ha estudiado.',
  after: 'En el juego, haz una ronda de 24 destellos y apunta los milisegundos. Compara semanas, no días.',
  Figure: FlashFig,
  make: (kind, rnd) => MAKE[kind](rnd),
}
export default school

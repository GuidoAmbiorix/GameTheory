import type { Tile } from '../rules'
import type { DrillKind } from './drills'

export interface Step { text: string; /** Fichas de ejemplo, sueltas o en cadena. */ tiles?: Tile[]; chain?: boolean }
export interface Module { id: string; stage: string; title: string; goal: string; steps: Step[]; drills: DrillKind[] }

/** Aciertos que hacen falta de cada ronda. */
export const ROUND = 8
export const PASS = 6

export const MODULES: Module[] = [
  { id: 'ficha', stage: 'Desde cero', title: 'La ficha', goal: 'Reconocer las 28 fichas y sumar sus puntos.', drills: ['puntos'], steps: [
    { text: 'Una ficha tiene dos mitades. Cada mitad muestra un número del 0 al 6; el 0 se llama blanco.', tiles: [[2, 5], [0, 3]] },
    { text: 'Existe una sola ficha para cada combinación. En total son 28: 21 con dos números distintos y 7 dobles.', tiles: [[0, 0], [1, 1], [2, 2], [3, 3], [4, 4], [5, 5], [6, 6]] },
    { text: 'Los puntos de una ficha son la suma de sus mitades. La más pesada es 6·6, con 12; la más ligera es 0·0, con 0.', tiles: [[6, 6], [6, 5], [0, 0]] },
    { text: 'Cada número aparece en siete fichas. Estas son todas las que llevan 4. No hay más: por eso se pueden contar.', tiles: [[4, 0], [4, 1], [4, 2], [4, 3], [4, 4], [4, 5], [4, 6]] },
    { text: 'Para sumar tu mano rápido, junta dieces: aquí 6·4 hace 10, y 5·3 con 1·1 hacen otros 10.', tiles: [[6, 4], [5, 3], [1, 1]] },
  ] },
  { id: 'jugar', stage: 'Desde cero', title: 'Poner una ficha', goal: 'Saber qué puedes jugar y cuándo debes pasar.', drills: ['jugables'], steps: [
    { text: 'Juegan cuatro, con siete fichas cada uno. Tu compañero se sienta enfrente. El turno pasa a la derecha: tú, rival derecho, compañero, rival izquierdo.' },
    { text: 'Las fichas forman una cadena. Se unen por números iguales: 3 con 3, 5 con 5.', tiles: [[2, 3], [3, 3], [3, 5]], chain: true },
    { text: 'La cadena tiene dos extremos libres. Aquí son 2 y 5. Solo puedes jugar una ficha que lleve un 2 o un 5.', tiles: [[2, 3], [3, 3], [3, 5]], chain: true },
    { text: 'Al jugar, cambias un extremo. Si pones 5·1, el 5 queda tapado y el nuevo extremo es 1. Tu jugada siempre decide qué número ve el siguiente.', tiles: [[2, 3], [3, 3], [3, 5], [5, 1]], chain: true },
    { text: 'Si no tienes ninguno de los dos números, pasas. Si tienes uno, estás obligado a jugar. No se roban fichas.' },
  ] },
  { id: 'ganar', stage: 'Desde cero', title: 'Cómo se gana', goal: 'Dominar, trancar y calcular lo que se cobra.', drills: ['cobro'], steps: [
    { text: 'Una mano se gana de dos formas. Dominar: soltar tu última ficha. La pareja cobra los puntos que quedan en las otras tres manos, incluidos los de tu compañero.' },
    { text: 'Trancar: los dos extremos muestran un número cuyas siete fichas ya salieron. Nadie puede jugar. Gana la pareja con menos puntos en la mano y cobra todo.', tiles: [[1, 4], [4, 4], [4, 0]], chain: true },
    { text: 'Capicúa: dominas con una ficha que entraba por los dos lados, con extremos distintos. Aquí suma 25 más. En otras mesas vale distinto o no cuenta.', tiles: [[1, 4], [4, 2]], chain: true },
    { text: 'En tranque empatado nadie cobra. La partida sigue, mano tras mano, hasta la meta. Las casas cambian la meta y los premios: acuérdalos antes de sentarte.' },
    { text: 'Todas las fichas suman 168, 6 puntos de media. Si a un jugador le quedan 3 fichas y no las ves, calcula unos 18 puntos.' },
  ] },
  { id: 'contar', stage: 'Cuenta', title: 'Contar hasta siete', goal: 'Saber cuántas fichas de un número siguen escondidas.', drills: ['siete'], steps: [
    { text: 'La cuenta base: faltan = 7 − las que ves en la mesa − las que tienes en la mano. Todo lo demás se construye sobre esto.' },
    { text: 'Cuidado con la mesa: cuenta fichas, no mitades. Cada unión muestra el mismo número dos veces, pero son dos fichas distintas. Y un doble es una sola ficha.', tiles: [[1, 3], [3, 3], [3, 6]], chain: true },
    { text: 'En esta cadena hay tres fichas con 3. Si tú tienes una más, quedan 7 − 3 − 1 = 3 escondidas entre los otros tres jugadores.', tiles: [[1, 3], [3, 3], [3, 6]], chain: true },
    { text: 'No cuentes los siete números. Cuenta los dos extremos, y si tienes un doble en la mano, también el suyo.' },
    { text: 'Faltan cero y tú tienes una: ese extremo es tuyo. Nadie más puede jugarlo. Faltan cero y no tienes: ese extremo murió.' },
  ] },
  { id: 'dobles', stage: 'Mi mano', title: 'Los dobles', goal: 'Detectar qué doble corre peligro de quedarse.', drills: ['doble'], steps: [
    { text: 'Una ficha como 4·6 entra por el 4 o por el 6. El doble 4·4 solo entra por el 4. Tiene la mitad de oportunidades.', tiles: [[4, 6], [4, 4]] },
    { text: 'Su peligro crece con la cuenta. Si ya viste seis fichas con 4, contando el doble, solo queda una que pueda volver a abrirte el 4.' },
    { text: 'En la simulación, soltar un doble rinde unos 3 puntos cuando has visto tres o menos de su número, y unos 9 cuando has visto cinco o más. No es urgente al inicio; sí lo es después.' },
    { text: 'Con dos dobles, sale primero el que tiene menos fichas escondidas de su número. No el más pesado.', tiles: [[6, 6], [2, 2]] },
  ] },
  { id: 'mano', stage: 'Mi mano', title: 'Salir y ordenar la mano', goal: 'Elegir la salida y conservar siempre una entrada.', drills: ['salida', 'libre'], steps: [
    { text: 'Al recibir la mano, agrúpala por números. Busca tres cosas: el número que más repites, los números que te faltan y tus dobles.', tiles: [[5, 5], [5, 2], [5, 0], [5, 4], [1, 3], [6, 0], [6, 6]] },
    { text: 'Para salir, busca un doble acompañado: un doble con más fichas de su número. Con dos o más compañeras rinde de 9 a 13 puntos más que otras salidas; un doble solo no da ventaja.', tiles: [[5, 5], [5, 2], [5, 0], [5, 4]] },
    { text: 'Durante la mano, antes de soltar una ficha mira qué te queda para los extremos que dejas. Quedarte sin entrada cuesta unos 6 puntos.' },
    { text: 'Deja en la mesa números que repites. Al inicio ayuda poco; al final mucho, porque quedan menos fichas en otras manos.' },
    { text: 'El peso solo desempata. En la simulación, poner los puntos por delante de lo demás empeoró el juego.' },
  ] },
  { id: 'pases', stage: 'Observa', title: 'Leer los pases', goal: 'Convertir cada pase en fichas descartadas.', drills: ['pase', 'quien'], steps: [
    { text: 'Alguien pasa con 5 y 2 en los extremos. Eso significa que no tiene ninguna ficha con 5 ni con 2, y será verdad hasta el final de la mano.' },
    { text: 'De un golpe quedan descartadas 13 fichas para esa persona: siete con 5, siete con 2, y 5·2 que se cuenta una sola vez.' },
    { text: 'Guárdalo como una etiqueta en la persona: «derecha, sin 5 ni 2». No recuerdes la jugada; recuerda la etiqueta.' },
    { text: 'Las etiquetas se suman. Si falta 5·4, y ni la derecha ni tu compañero pueden tenerla, la tiene la izquierda. No es una sospecha: es seguro.' },
    { text: 'Dos números iguales en los extremos dan una sola etiqueta. Si pasa con 3 y 3, solo sabes que no tiene 3.' },
  ] },
  { id: 'pistas', stage: 'Observa', title: 'Pistas y certezas', goal: 'Separar lo que sabes de lo que sospechas.', drills: ['certeza'], steps: [
    { text: 'Cuando alguien juega, no pasa: tenía al menos esa ficha. Lo que eligió dice algo, pero menos de lo que parece.' },
    { text: 'Si tapó el 4 y dejó un 1, quizá tiene más unos. O quizá no tenía otra jugada. Es una pista: mueve tu estimación un poco.' },
    { text: 'Las pistas que más pesan: repetir el mismo número dos veces, abrir la mano con un número, y pensar mucho antes de jugar.' },
    { text: 'Que alguien no tape un extremo durante varios turnos sugiere que no puede, pero tampoco lo prueba: quizá lo está guardando.' },
    { text: 'Orden de confianza: 1) lo que se ve, 2) los pases, 3) lo que se deduce de los pases, 4) las pistas. Decide con lo más alto que tengas.' },
  ] },
  { id: 'atacar', stage: 'Anticipa', title: 'Atacar al que sigue', goal: 'Dejarle números que no tiene sin quedarte fuera.', drills: ['siguiente'], steps: [
    { text: 'Después de ti juega el rival derecho. Lo que dejas en los extremos es lo que él recibe.' },
    { text: 'Si tiene etiqueta «sin 5», cada jugada tuya que deje un 5 le quita la mitad de las opciones. Rinde unos 10 puntos.' },
    { text: 'Si los dos extremos llevan números que le faltan, pasa seguro. A eso se le llama cuadrar cuando los dos extremos quedan iguales. Rinde unos 13.' },
    { text: 'La condición: que tú puedas volver a entrar. Cerrar la mesa sin tener salida también te cierra a ti.' },
    { text: 'Y cada pase nuevo te da otra etiqueta. Atacar también es una forma de preguntar.' },
  ] },
  { id: 'pareja', stage: 'Pareja', title: 'Jugar con el compañero', goal: 'Decidir cuándo ayudarlo y cuándo hacerle pasar.', drills: ['companero'], steps: [
    { text: 'La mano la gana la pareja. Si él domina, cobras igual. Mira quién tiene menos fichas entre los dos: ese suele ser quien puede cerrar.' },
    { text: 'Él también tiene etiquetas. Si pasó con 3, dejar 3 en los dos extremos lo saca del juego.' },
    { text: 'Se dice que eso nunca se hace. La simulación matiza: si tú tienes salida, rinde unos 14 puntos de media, quizá porque a menudo los rivales tampoco pueden jugar. Si no la tienes, pierde unos 7.' },
    { text: 'Tapar el número que él puso no cambió el resultado en las pruebas. Con una persona puede importar más, porque quizá contaba con ese número. Evítalo cuando tengas otra jugada igual de buena.' },
    { text: 'La única conversación permitida son las fichas. Juega de forma que se te entienda: repetir un número dice «este es el mío».' },
  ] },
  { id: 'tranque', stage: 'Anticipa', title: 'Trancar o no', goal: 'Decidir un tranque con una cuenta de diez segundos.', drills: ['tranque'], steps: [
    { text: 'Primero, ¿es tranque? Los dos extremos iguales y las siete fichas de ese número ya en la mesa.' },
    { text: 'Luego estima. Tus puntos los sabes. Para los demás: 6 puntos por ficha escondida.' },
    { text: 'Ejemplo: tienes 9 puntos, tu compañero 3 fichas y los rivales 4 y 3. Nosotros: 9 + 18 = 27. Ellos: 7 × 6 = 42. Ventaja de 15: tranca.' },
    { text: 'Afina la media: si ya salieron muchas fichas pesadas, lo escondido pesa menos de 6; si faltan los seises, más.' },
    { text: 'El corte está en 10 puntos de ventaja. Con menos, la incertidumbre se come la ganancia y conviene seguir jugando.' },
  ] },
  { id: 'final', stage: 'Anticipa', title: 'Las últimas tres fichas', goal: 'Planear el orden completo del cierre.', drills: ['ultima'], steps: [
    { text: 'Con tres fichas en la mano hay seis órdenes posibles. Aquí ya no se improvisa: se planea hasta la última.' },
    { text: 'Empieza por el final: ¿con cuál quiero dominar? La mejor última es la que entra por un número que otros ya no pueden tapar.' },
    { text: 'Cuenta los dos números de esa ficha. Si de uno no queda ninguna escondida, ese extremo te espera.' },
    { text: 'Después elige la primera: la que abre camino a la segunda. Los dobles casi nunca deben ser la última.' },
    { text: 'Mira también a los rivales: si uno tiene una sola ficha, evitar que entre vale más que tu propio plan.' },
  ] },
  { id: 'todo', stage: 'Todo junto', title: 'COMPA completo', goal: 'Aplicar las cinco miradas y la escalera sin ayuda.', drills: ['libre', 'siguiente', 'ultima', 'siete', 'pase', 'doble', 'tranque', 'companero'], steps: [
    { text: 'Antes de cada jugada: Cuenta, Observa, Mi mano, Pareja, Anticipa. Las cinco miradas reúnen información; todavía no deciden.' },
    { text: 'Para decidir, baja la escalera y detente en el primer peldaño que se cumpla: ganar ya, dejar sin juego al que sigue, darle un número que le falta, salvar un doble, conservar salida, soltar peso.' },
    { text: 'Puse una máquina a jugar solo con esa escalera. Ganó el doble de manos que perdió contra quien juega al azar, y quedó a la par de máquinas que imaginan 12 repartos por jugada. No es perfecta, pero cabe en la cabeza.' },
    { text: 'Al principio irás lento. Usa el entrenador en la partida y tapa una letra cada vez, hasta que no lo necesites.' },
  ] },
]
export const moduleById = (id: string) => MODULES.find((m) => m.id === id)
export const refOf = (id: string) => `escuela-${id}`

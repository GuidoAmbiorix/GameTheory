// El marco mental: COMPA, cinco miradas en orden antes de cada jugada, y los nodos del mapa.
export type Letter = 'C' | 'O' | 'M' | 'P' | 'A'
export interface Idea {
  id: string
  title: string
  /** Regla corta para recordar en la mesa. */
  rule: string
  why: string
  /** Puntos medidos con el simulador (ver MEASURE). */
  value?: string
  module: string
}
export interface Branch { letter: Letter; name: string; question: string; ideas: Idea[] }

/** Cómo se obtuvieron los valores: se muestra tal cual en la escuela. */
export const MEASURE = 'Los puntos salen de miles de manos jugadas por las máquinas de esta app: cuánto rinde esa jugada frente al promedio de tus otras opciones, contando 15 puntos extra por ganar la mano. Las máquinas no usan señas, así que con un compañero que las entienda algunos valores pueden cambiar.'

export const BRANCHES: Branch[] = [
  { letter: 'C', name: 'Cuenta', question: '¿Qué queda por salir de los dos extremos?', ideas: [
    { id: 'siete', title: 'Siete de cada número', rule: 'Faltan = 7 − mesa − mi mano.', why: 'Cada número está en siete fichas. Restar lo que ves te dice cuántas quedan escondidas, y es la cuenta que sostiene a todas las demás.', module: 'contar' },
    { id: 'extremos', title: 'Solo importan los extremos', rule: 'Cuenta dos números, no siete.', why: 'En cada turno solo se puede jugar por dos números. Contar solo esos hace que la cuenta quepa en la cabeza.', module: 'jugar' },
    { id: 'puntos', title: '168 puntos, 6 por ficha', rule: 'Ficha escondida = 6 puntos.', why: 'Las 28 fichas suman 168: 6 de media. Con eso estimas cualquier mano ajena sin verla.', module: 'ganar' },
    { id: 'adelante', title: 'Quién va adelante', rule: 'Menos fichas y turno antes = lleva la mano.', why: 'Quien sale lleva una ficha de ventaja mientras no pase. En la simulación, la pareja que sale gana cerca del 56 % de las manos.', value: '56 % de las manos', module: 'pareja' },
  ] },
  { letter: 'O', name: 'Observa', question: '¿Qué le falta a cada uno?', ideas: [
    { id: 'pase', title: 'Un pase es certeza', rule: 'Pasó = no tiene ninguno de los dos números.', why: 'Es la única información segura del juego, y vale hasta el final de la mano: nadie roba fichas.', module: 'pases' },
    { id: 'reparto', title: 'Quién puede tenerla', rule: 'Si dos no lo tienen, lo tiene el tercero.', why: 'Las fichas escondidas están en tres manos. Cada pase descarta una y concentra las fichas en las demás.', module: 'pases' },
    { id: 'pista', title: 'Jugar es una pista', rule: 'Pudo jugar otra cosa y eligió esa.', why: 'Una jugada libre sugiere que le conviene ese número, pero no lo prueba: pudo ser la única que tenía.', module: 'pistas' },
    { id: 'grados', title: 'Certeza primero, pista después', rule: 'Nunca cambies un pase por una corazonada.', why: 'Cuando una pista contradice un pase, manda el pase. Mezclarlos es el error más común al leer la mesa.', module: 'pistas' },
  ] },
  { letter: 'M', name: 'Mi mano', question: '¿Qué se me puede quedar?', ideas: [
    { id: 'dobles', title: 'Los dobles estorban', rule: 'Con cinco o más vistas, el doble sale ya.', why: 'Un doble entra por un solo número; las demás, por dos. Cuantas más fichas de ese número salieron, menos veces podrás jugarlo.', value: '+9 con cinco o más vistas; +3 con tres o menos', module: 'dobles' },
    { id: 'salida', title: 'Guarda una salida', rule: 'Antes de soltar: ¿con qué vuelvo a entrar?', why: 'Si ningún extremo que dejas te sirve, dependes de lo que hagan otros tres.', value: '−6 si te quedas sin salida', module: 'mano' },
    { id: 'palo', title: 'Tu número fuerte', rule: 'Deja en la mesa lo que tú repites.', why: 'Si tienes varias de un número, cada vez que quede en un extremo es probable que otros pasen y tú no.', value: '+2 al inicio, +4 a la mitad, +9 al final', module: 'mano' },
    { id: 'pesadas', title: 'La pesada desempata', rule: 'Entre dos iguales, la de más puntos.', why: 'Suelta puntos que los rivales podrían cobrar. Es un desempate: por sí sola vale poco.', value: '+1 a +4', module: 'mano' },
  ] },
  { letter: 'P', name: 'Pareja', question: '¿Cómo queda mi compañero?', ideas: [
    { id: 'juntos', title: 'Da igual quién domina', rule: 'Su victoria vale lo mismo que la tuya.', why: 'Los puntos son de la pareja. Si él tiene menos fichas, tu trabajo es abrirle camino, no lucirte.', module: 'pareja' },
    { id: 'ahogo', title: 'Hacerle pasar tiene precio', rule: 'Solo si yo tengo salida.', why: 'El consejo popular dice que nunca hagas pasar al compañero. Medido, depende: si después entras tú, suele valer la pena; si no, regalas la mano.', value: '+14 con salida, −7 sin salida', module: 'pareja' },
    { id: 'tapar', title: 'Tapar su número no es pecado', rule: 'Evítalo solo si no cuesta nada.', why: 'En la simulación no cambia el resultado. Con una persona que juega contando con ese número sí puede importar; úsalo para elegir entre jugadas parecidas.', value: '0', module: 'pareja' },
    { id: 'ayuda', title: 'Quién ayuda a quién', rule: 'El que va adelante corre; el otro ataca.', why: 'Es un criterio para repartir tareas. No lo medí: tómalo como guía y no como regla.', module: 'pareja' },
  ] },
  { letter: 'A', name: 'Anticipa', question: '¿Qué le dejo al que sigue?', ideas: [
    { id: 'falta', title: 'Dale lo que no tiene', rule: 'Un extremo que le falte ya le quita opciones.', why: 'El rival de tu derecha juega justo después. Es a quien más puedes limitar.', value: '+10', module: 'atacar' },
    { id: 'cuadrar', title: 'Ciérrale los dos', rule: 'Dos extremos que le faltan = pasa seguro.', why: 'Un pase suyo es un turno regalado para tu pareja.', value: '+13', module: 'atacar' },
    { id: 'tranque', title: 'Trancar es una cuenta', rule: 'Rivales × 6 contra nosotros × 6.', why: 'Tranca si estimas más de 10 puntos de ventaja. Parejo, mejor sigue jugando.', value: '+36 con ventaja, −4 parejo, −45 con desventaja', module: 'tranque' },
    { id: 'ultima', title: 'Prepara la última', rule: 'Con tres fichas, planea las tres.', why: 'Al final ya hay pocas fichas ocultas. Elige el orden que deja tu última ficha en un extremo que otros no puedan tapar.', module: 'final' },
  ] },
]
export const IDEAS = BRANCHES.flatMap((b) => b.ideas.map((i) => ({ ...i, letter: b.letter })))

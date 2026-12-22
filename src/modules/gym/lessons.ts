import type { GymId } from '@/db/database'

export interface MiniLesson {
  title: string
  steps: { text: string; ask?: { q: string; options: string[]; answer: number; why: string } }[]
  takeaway: string
}

export const GYM_LESSONS: Partial<Record<GymId, MiniLesson>> = {
  trenes: {
    title: 'La red de vías es un árbol de juego',
    steps: [
      { text: 'Cada cambio de vía es una decisión y cada estación un resultado. Es la misma figura que un árbol de juego: de un nodo salen ramas y cada camino termina en un final distinto.' },
      { text: 'Para saber qué hacer, empieza por la estación y retrocede. El último cambio antes de ella tiene una sola posición correcta; el anterior también, y así hasta el tren. Eso es razonar hacia atrás.', ask: { q: 'Un tren debe pasar tres cambios para llegar a su estación. ¿Cuántas combinaciones de esos tres cambios lo llevan bien?', options: ['Una', 'Tres', 'Ocho'], answer: 0, why: 'Hay ocho combinaciones posibles, pero desde la estación hacia atrás solo un camino lleva a ella.' } },
      { text: 'No hace falta fijar todo el camino al salir. Un cambio solo importa en el instante en que el tren lo pisa; antes puedes usarlo para otro tren.', ask: { q: 'El tren A está a punto de pisar el cambio 1; el B acaba de salir del túnel. ¿A cuál atiendes?', options: ['Al B, porque le falta más camino', 'Al A, porque su decisión vence antes', 'A los dos por igual'], answer: 1, why: 'Se ordena por la decisión que vence primero, no por el tren que salió primero ni por el que más te preocupa.' } },
      { text: 'Cuando no alcanza para todos, atender un tren tiene un costo de oportunidad: el tren que dejas de atender.', ask: { q: 'Solo puedes salvar uno: un tren normal (cuenta 1) o uno dorado (cuenta 2). El dorado te saldría bien 3 de cada 4 veces; el normal, siempre.', options: ['El normal: es seguro', 'El dorado: vale más en promedio', 'Da igual'], answer: 1, why: 'El dorado vale 2 × 0,75 = 1,5 esperados frente a 1. Al repetirse muchas veces, manda el promedio.' } },
    ],
    takeaway: 'Retrocede desde el destino para saber qué hacer, y atiende primero la decisión que vence antes. Sirve igual para trenes, plazos y negociaciones.',
  },
  relampago: {
    title: 'Leer una matriz en tres miradas',
    steps: [
      { text: 'En cada casilla, el primer número es tuyo y el segundo del rival. Tú eliges fila; el rival elige columna. El error más común es comparar números de personas distintas.' },
      { text: 'Primera mirada: tapa una columna y compara solo tus dos números de la otra. El mayor señala tu mejor respuesta a esa jugada del rival.', ask: { q: 'Con el rival en la izquierda, arriba te paga 3 y abajo 5. A él le pagan 9 arriba y 0 abajo. ¿Qué fila eliges?', options: ['Arriba, porque él gana más', 'Abajo, porque 5 es más que 3'], answer: 1, why: 'Tu mejor respuesta solo compara tus pagos. Los del rival sirven para predecir qué hará él.' } },
      { text: 'Segunda mirada: repítelo en la otra columna. Si gana la misma fila en las dos, es dominante y no necesitas adivinar nada.', ask: { q: 'Arriba te paga 4 y 1; abajo te paga 2 y 6. ¿Tienes fila dominante?', options: ['Sí, arriba', 'Sí, abajo', 'No'], answer: 2, why: 'A la izquierda gana arriba (4 a 2) y a la derecha gana abajo (6 a 1): depende de lo que haga el rival.' } },
      { text: 'Tercera mirada: haz lo mismo desde su lado, comparando sus números dentro de cada fila. Donde coinciden tu mejor respuesta y la suya está el equilibrio de Nash.', ask: { q: '¿Qué define a un equilibrio de Nash?', options: ['La suma de pagos más alta', 'Que nadie gana cambiando solo su jugada', 'Que los dos ganan lo mismo'], answer: 1, why: 'Puede ser un mal resultado para ambos, como en el dilema del prisionero, y aun así nadie mejora moviéndose solo.' } },
    ],
    takeaway: 'Tus números para elegir, los suyos para predecir. Si no tienes dominante, busca si la tiene él.',
  },
  visual: {
    title: 'Mirar sin perseguir',
    steps: [
      { text: 'Los ojos tardan alrededor de un quinto de segundo en saltar a un punto nuevo. Si el destello dura menos, perseguirlo llega tarde: hay que captarlo sin mover la vista.' },
      { text: 'Fija la mirada en la cruz y deja que el resto llegue de lado. La visión periférica es buena detectando posición y contraste, y mala leyendo detalles.', ask: { q: 'La pieza exige detalle y el círculo solo posición. ¿Dónde pones la vista?', options: ['En el centro, siempre', 'En el borde, buscando el círculo', 'Moviéndola en círculos'], answer: 0, why: 'El centro del ojo resuelve la pieza y la periferia basta para ubicar el círculo.' } },
      { text: 'La duración se ajusta sola hasta que fallas unas 3 de cada 10. Fallar es parte del diseño: indica que estás en tu límite.', ask: { q: 'Fallas varias seguidas y los destellos se alargan. ¿Qué significa?', options: ['Que estás empeorando', 'Que el ejercicio vuelve a buscar tu límite', 'Que debes empezar de nuevo'], answer: 1, why: 'La escalera sube y baja alrededor de tu umbral. La medida es el promedio del final, no una racha.' } },
    ],
    takeaway: 'Ancla la vista en lo que exige detalle y deja que la periferia avise. Compárate con tus sesiones anteriores, en la misma pantalla.',
  },
  regla: {
    title: 'Una prueba que no puede fallar no enseña',
    steps: [
      { text: '2-4-6 cumple una regla secreta. Casi todos piensan «suben de dos en dos» y prueban 8-10-12. Sale «sí» y se sienten más seguros.' },
      { text: 'Pero 8-10-12 también cumple «son pares», «van en aumento» y muchas más. Ese «sí» no separa tu idea de las otras.', ask: { q: 'Crees que la regla es «suben de dos en dos». ¿Qué prueba enseña más?', options: ['20 · 22 · 24', '1 · 2 · 10', '100 · 102 · 104'], answer: 1, why: 'Según tu idea debería dar «no». Si da «sí», tu idea queda descartada de golpe; las otras dos solo pueden darte la razón.' } },
      { text: 'Piensa en las ideas rivales que siguen vivas y busca un trío donde discrepen. Cuanto más pareja sea la división, más aprendes salga lo que salga.', ask: { q: 'Quedan dos ideas: «van en aumento» y «los tres son pares». ¿Qué trío las separa?', options: ['2 · 4 · 8', '1 · 3 · 5', '10 · 12 · 14'], answer: 1, why: 'Va en aumento pero no tiene pares: las dos ideas predicen respuestas distintas. En los otros tríos ambas predicen «sí».' } },
      { text: 'Fuera del juego funciona igual: antes de decidir, pregunta qué verías si estuvieras equivocado, y ve a mirar justo ahí.' },
    ],
    takeaway: 'No busques pruebas a favor: busca la prueba que hundiría tu idea. Si sobrevive, vale más.',
  },
  calibracion: {
    title: 'Que tu 80 % signifique 80 %',
    steps: [
      { text: 'Estar calibrado no es saberlo todo. Es que, entre las cosas de las que dices estar 80 % seguro, aciertes unas 8 de cada 10.' },
      { text: 'El puntaje Brier castiga el cuadrado de la distancia entre tu confianza y lo que pasó. Por eso la seguridad equivocada sale muy cara.', ask: { q: 'Fallas una pregunta. ¿Cuánto pagas con 100 % de confianza comparado con 50 %?', options: ['El doble', 'Cuatro veces más', 'Lo mismo'], answer: 1, why: 'Con 100 % pagas 1² = 1; con 50 %, 0,5² = 0,25.' } },
      { text: 'Con este puntaje no conviene exagerar ni esconderse: lo mejor en promedio es decir justo lo que crees.', ask: { q: 'Crees que aciertas 7 de cada 10. ¿Qué confianza te da mejor puntaje a la larga?', options: ['100 %, para ganar más cuando aciertas', '70 %', '50 %, para no arriesgar'], answer: 1, why: 'A 70 % pagas 0,21 de media; a 50 %, 0,25; a 100 %, 0,30.' } },
      { text: 'Para estimar mejor: parte de lo frecuente que es el caso, busca una razón de que estés equivocado y ajusta. Imaginar una apuesta también ayuda.', ask: { q: 'Dices 90 %. ¿Preferirías apostar a tu respuesta o a sacar una bola roja de una urna con 90 rojas y 10 azules?', options: ['Si prefiero la urna, mi 90 % es demasiado alto', 'Si prefiero la urna, mi 90 % es demasiado bajo'], answer: 0, why: 'Si la urna te parece mejor apuesta, en realidad confías menos de 90 % en tu respuesta.' } },
    ],
    takeaway: 'Di el número que de verdad crees, regístralo y compáralo con tus aciertos. La diferencia es lo que tienes que corregir.',
  },
  dilema: {
    title: 'Averiguar con quién juegas tiene un precio',
    steps: [
      { text: 'En una sola ronda, traicionar siempre paga más. Al repetirse aparece el futuro: lo que haces hoy cambia lo que el otro hará mañana.' },
      { text: 'Contra «ojo por ojo», traicionar te da 5 una vez, pero la ronda siguiente te lo cobra.', ask: { q: 'Quedan muchas rondas contra «ojo por ojo». ¿Qué te da más?', options: ['Cooperar siempre', 'Traicionar siempre', 'Alternar traición y cooperación'], answer: 0, why: 'Cooperar da 3 por ronda; traicionar siempre baja a 1; alternar da 5 y 0, que son 2,5 de media.' } },
      { text: 'Pero no sabes quién es. Si solo cooperas, «siempre coopera», «ojo por ojo» y «rencorosa» se ven exactamente iguales.', ask: { q: '¿Qué jugada las distingue?', options: ['Cooperar más tiempo', 'Traicionar una vez y mirar qué hace después', 'Ninguna'], answer: 1, why: 'Una no reacciona, otra responde una vez y otra no perdona nunca. Solo la reacción a una traición las separa.' } },
      { text: 'Esa prueba cuesta. Contra la rencorosa, una sola traición arruina el resto de la partida.', ask: { q: '¿Cuándo vale la pena probar?', options: ['Siempre en la primera ronda', 'Cuando lo que ganarías sabiéndolo supera lo que puedes perder', 'Nunca'], answer: 1, why: 'Es el equilibrio entre explorar y aprovechar. Si queda mucho juego y sospechas que el otro no reacciona, informarte vale más.' } },
    ],
    takeaway: 'Empieza cooperando, observa las reacciones y prueba solo cuando la información valga más que el riesgo.',
  },
  niebla: {
    title: 'Medir antes de culparte',
    steps: [
      { text: 'La sensación de niebla y el rendimiento no siempre coinciden. Medir los dos evita que un mal día parezca una mala cabeza.' },
      { text: 'Lo que más delata el sueño insuficiente no es ir algo más lento, sino los lapsos: momentos en que la atención se apaga y la respuesta llega muy tarde.', ask: { q: 'Dos días tienen la misma mediana, pero hoy hay muchos más lapsos. ¿Qué sugiere?', options: ['Nada: la mediana es igual', 'Que hoy tu atención es más inestable'], answer: 1, why: 'La mediana ignora los extremos. Los lapsos son justamente esos extremos.' } },
      { text: 'Una medida suelta dice poco: cambian la hora, el café y el aparato.', ask: { q: '¿Cómo sabrías si dormir 7 horas te ayuda?', options: ['Comparando hoy con ayer', 'Comparando varios días con y sin ese sueño, a la misma hora', 'Preguntando qué les funciona a otros'], answer: 1, why: 'Varios días a cada lado promedian el azar. Aun así es una pista: otras cosas pudieron cambiar a la vez.' } },
      { text: 'Si la niebla dura semanas, empeora o te impide funcionar, el siguiente paso es un médico y no otro juego: hay causas frecuentes que se detectan con una consulta y análisis de sangre.' },
    ],
    takeaway: 'Mide igual, a la misma hora y varios días. Usa el resultado para probar cambios de sueño y ejercicio, no para juzgarte.',
  },
  subasta: {
    title: 'Ganar también informa',
    steps: [
      { text: 'Varias personas estiman el mismo valor. En promedio aciertan, pero cada una se equivoca un poco hacia arriba o hacia abajo.' },
      { text: 'Gana la oferta más alta, y esa suele venir de quien más exageró. El promedio de todas las estimaciones es bueno; la mayor de todas, no.', ask: { q: 'Cinco personas estiman sin sesgo y tú resultas tener la estimación más alta. ¿Cómo está probablemente?', options: ['Por encima del valor real', 'Justo en el valor real', 'Por debajo del valor real'], answer: 0, why: 'Cada una es imparcial por separado, pero la más alta fue elegida por ser alta. Esa selección es la maldición del ganador.' } },
      { text: 'La corrección se hace antes de ofertar: supón que ya ganaste, es decir, que nadie estimó más que tú. ¿Cuánto vale el objeto en ese caso?', ask: { q: 'Pasas de 2 rivales a 6, con el mismo margen de error. ¿Qué pasa con el valor esperado si ganas?', options: ['Sube', 'Baja', 'No cambia'], answer: 1, why: 'Ser el más alto entre siete exige un error más optimista que serlo entre tres. Más competencia pide más cautela, no menos.' } },
      { text: 'Recortar demasiado también cuesta: nunca ganas. Con errores repartidos por igual, restar cerca de todo el margen de error es una buena guía.', ask: { q: 'Estimas 70 y el error llega a 12. ¿Qué oferta sigue esa guía?', options: ['70', '64', '58'], answer: 2, why: '70 − 12 = 58. Si ganas con esa oferta, el valor real no puede estar por debajo de lo que pagas.' } },
    ],
    takeaway: 'Antes de competir por algo, pregunta: si gano, ¿qué me dice eso sobre lo que los demás vieron y yo no? Vale para subastas, fichajes, compras de empresas y casas.',
  },
  mentiroso: {
    title: 'Contar lo que no ves',
    steps: [
      { text: 'Cada dado oculto muestra un número concreto 1 de cada 6 veces. Con 6 dados ocultos esperas uno de cada número. Súmale los tuyos y tienes tu punto de partida.', ask: { q: 'Tienes dos cincos y el rival esconde 6 dados. ¿Cuántos cincos esperas en total?', options: ['Dos', 'Tres', 'Cuatro'], answer: 1, why: 'Los tuyos, 2, más 6 × 1/6 = 1 oculto en promedio.' } },
      { text: 'Que el promedio sea uno no lo garantiza. Entre 6 dados ocultos, que haya al menos uno ocurre unas 67 de cada 100 veces; al menos dos, solo unas 26.', ask: { q: 'Sin ningún cuatro propio y con 6 dados ocultos, te dicen «hay 2 cuatros». ¿Qué haces si solo miras los números?', options: ['Creerle', 'Llamar mentira'], answer: 1, why: 'Al menos dos cuatros entre 6 dados sale unas 26 de cada 100 veces: llamar acierta cerca de 74.' } },
      { text: 'Pero el rival ve sus dados. Si apuesta cuatros, es más probable que tenga cuatros. Su apuesta es una señal y debe mover tu estimación.', ask: { q: '¿Cuánto debe mover tu estimación la apuesta de alguien que farolea a menudo?', options: ['Mucho', 'Poco', 'Nada, nunca'], answer: 1, why: 'Una señal informa según cuánto cambia entre quien tiene la carta y quien no. Si apuesta igual en ambos casos, casi no dice nada.' } },
      { text: 'Lo mismo vale para ti: si solo apuestas números que tienes, tus apuestas cuentan tus dados. Farolear de vez en cuando protege tus apuestas verdaderas.' },
    ],
    takeaway: 'Parte de la frecuencia base, suma lo que sabes y ajusta por lo que revela el otro. En ese orden: empezar por la historia del rival lleva a creer de más.',
  },
}

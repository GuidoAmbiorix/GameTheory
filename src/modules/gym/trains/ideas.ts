// Modo «Ideas»: cada tren trae un caso y cada estación es un concepto de los libros.
// `clue` explica cómo reconocer el concepto; se muestra al fallar.
export interface IdeaStation {
  slug: string
  label: string
  clue: string
  cases: string[]
}
export interface IdeaPack {
  id: string
  title: string
  /** De la más básica a la más fina: los niveles bajos usan las primeras. */
  stations: IdeaStation[]
}

export const PACKS: IdeaPack[] = [
  {
    id: 'jugadas',
    title: 'Jugadas estratégicas',
    stations: [
      { slug: 'razonar-hacia-atras', label: 'Pensar hacia atrás', clue: 'Se parte del final y se retrocede hasta la decisión de hoy.', cases: ['Fijas la fecha de entrega y calculas desde ahí qué hacer hoy.', 'Antes de mover, miras qué hará el otro al final y retrocedes.', 'Sabes que en la última ronda no cooperará; ajustas la penúltima.', 'Eliges carrera empezando por la vida que quieres a los 60.'] },
      { slug: 'compromiso', label: 'Compromiso', clue: 'Te quitas opciones a propósito para cambiar lo que los demás esperan de ti.', cases: ['Quemas los puentes detrás de ti para que nadie dude de que lucharás.', 'Pagas por adelantado una multa que pierdes si no cumples.', 'Firmas un contrato que te impide bajar el precio.', 'Anuncias en público tu meta para no poder echarte atrás.'] },
      { slug: 'amenaza-no-creible', label: 'Amenaza no creíble', clue: 'Llegado el momento, cumplirla dañaría a quien amenaza; por eso nadie la cree.', cases: ['«Si entras a mi mercado, regalaré todo», y eso lo quebraría.', 'Un padre amenaza con cancelar las vacaciones que ya pagó y quiere.', '«Si no me subes el sueldo, renuncio», sin otro empleo ni ahorros.', '«Si me dejas, no comeré nunca más».'] },
      { slug: 'punto-focal', label: 'Punto focal', clue: 'Sin hablar, todos coinciden en la opción que más resalta.', cases: ['Se pierden en la ciudad y ambos van a la plaza central.', 'Dos personas deben elegir el mismo número y dicen 1.', 'Sin acordarlo, reparten el dinero en mitades exactas.', 'Quedan «al mediodía» porque es la hora que destaca.'] },
      { slug: 'estrategia-mixta', label: 'Estrategia mixta', clue: 'Se elige al azar con proporciones calculadas para no ser predecible.', cases: ['El tirador reparte sus penaltis a ambos lados sin patrón.', 'El inspector visita fábricas en días sorteados.', 'Faroleas una de cada tres veces, decidida por el azar.', 'La patrulla cambia su ruta con un dado cada noche.'] },
      { slug: 'estrategia-dominante', label: 'Estrategia dominante', clue: 'Es la mejor opción haga lo que haga el otro.', cases: ['Haga lo que haga tu rival, anunciarte te deja más dinero.', 'Suba o baje el competidor, reducir tus costos te conviene.', 'Confiese o calle el otro, confesar te da menos cárcel.', 'Una opción te paga más en todas las columnas de la tabla.'] },
    ],
  },
  {
    id: 'cooperar',
    title: 'Cooperar y negociar',
    stations: [
      { slug: 'batna', label: 'Mejor alternativa', clue: 'Es lo que harás si no hay acuerdo; de ahí sale tu poder para decir que no.', cases: ['Antes de negociar el sueldo, consigues otra oferta de trabajo.', 'Sabes cuánto te darían en otro sitio si aquí no hay trato.', 'Rechazas la oferta porque tu plan B es mejor.', 'Buscas otro proveedor antes de sentarte con el actual.'] },
      { slug: 'juego-de-bienes-publicos', label: 'Bien público', clue: 'Todos disfrutan lo común, así que a cada uno le tienta no aportar.', cases: ['Todos usan la luz del pasillo; pocos pagan su cuota.', 'Nadie limpia la cocina compartida esperando que otro lo haga.', 'El barrio quiere vigilancia, pero cada vecino espera que pague otro.', 'Todo el equipo recibe la nota; dos no trabajaron.'] },
      { slug: 'ojo-por-ojo', label: 'Ojo por ojo', clue: 'Empieza cooperando y copia la última jugada del otro: castiga, pero también perdona.', cases: ['Cooperas al principio y luego devuelves exactamente lo que te hacen.', 'Te falló ayer, hoy no lo ayudas; hoy cumplió, mañana lo ayudas.', 'Un país baja aranceles y el otro copia cada cambio, suba o baje.', 'Respondes a cada traición una vez y vuelves a cooperar si él vuelve.'] },
      { slug: 'intereses-vs-posiciones', label: 'Intereses, no posiciones', clue: 'La posición es lo que se pide; el interés es para qué se pide.', cases: ['Uno quiere la cáscara y otro el jugo de la misma naranja.', 'Preguntas «¿para qué lo necesitas?» en vez de discutir la cifra.', 'Pide la ventana cerrada: en realidad le molesta el ruido.', 'Exige viernes libre; lo que necesita es recoger a su hijo.'] },
      { slug: 'anclaje', label: 'Ancla', clue: 'La primera cifra arrastra todas las que vienen después.', cases: ['Abres pidiendo muy alto y toda la charla gira cerca de esa cifra.', 'El precio tachado de 200 hace que 120 parezca poco.', 'Un número al azar en la ruleta cambia tu estimación.', 'La primera oferta de la casa marca todas las contraofertas.'] },
      { slug: 'reputacion', label: 'Reputación', clue: 'Lo que hiciste con otros cambia cómo te tratan los siguientes.', cases: ['Cumples con un cliente pequeño porque otros se enterarán.', 'Peleas con el primer rival para que los siguientes no entren.', 'El vendedor cuida sus reseñas aunque no volverá a verte.', 'Te prestan sin garantía porque siempre pagaste a los demás.'] },
    ],
  },
  {
    id: 'mercados',
    title: 'Información y mercados',
    stations: [
      { slug: 'costo-de-oportunidad', label: 'Costo de oportunidad', clue: 'El costo real de algo es lo mejor que dejas de hacer por ello.', cases: ['Ir al concierto gratis te cuesta lo que ganarías trabajando.', 'Usar tu local propio cuesta el alquiler que no cobras.', 'Una hora de reunión son las ventas que no hiciste.', 'Guardar dinero en casa cuesta el interés que no recibes.'] },
      { slug: 'seleccion-adversa', label: 'Selección adversa', clue: 'Antes del trato, quien sabe más es justo quien menos te conviene.', cases: ['Compran el seguro médico sobre todo los que saben que están enfermos.', 'En el mercado de usados, los buenos autos se retiran.', 'Un bufé libre barato atrae a quienes más comen.', 'Al subir la tasa del préstamo, solo lo piden los más arriesgados.'] },
      { slug: 'riesgo-moral', label: 'Riesgo moral', clue: 'Después del trato, alguien se cuida menos porque otro paga las consecuencias.', cases: ['Desde que tiene seguro, deja el auto sin llave.', 'El banco arriesga más porque sabe que lo rescatarán.', 'Con sueldo fijo y sin supervisión, se esfuerza menos.', 'Al alquilar un auto lo conduce peor que el suyo.'] },
      { slug: 'senal-costosa', label: 'Señal costosa', clue: 'Convence porque a quien miente le saldría demasiado cara.', cases: ['Ofreces 10 años de garantía: con un producto malo sería tu ruina.', 'Un título difícil demuestra capacidad aunque no uses lo aprendido.', 'El pavo real carga una cola que uno débil no podría mantener.', 'Inviertes tus propios ahorros para que otros crean en tu empresa.'] },
      { slug: 'maldicion-del-ganador', label: 'Maldición del ganador', clue: 'Gana la subasta quien más sobrestimó el valor.', cases: ['Ganas la licitación y descubres que nadie más la valoraba tanto.', 'La petrolera que más pujó fue la que más sobrestimó el pozo.', 'Te llevas el jugador del año y vale menos de lo que pagaste.', 'Al ganar el frasco de monedas, pagaste más de lo que contiene.'] },
      { slug: 'emparejamiento-estable', label: 'Emparejamiento estable', clue: 'No queda ninguna pareja que prefiera irse junta y dejar lo asignado.', cases: ['Médicos y hospitales quedan asignados y ningún par querría cambiarse.', 'Nadie encuentra a alguien mejor que también lo prefiera.', 'El sistema asigna escuelas y ninguna familia y escuela quieren saltárselo.', 'Tras el reparto, no hay dos personas que se escaparían juntas.'] },
    ],
  },
  {
    id: 'trampas',
    title: 'Trampas de la mente',
    stations: [
      { slug: 'costo-hundido', label: 'Costo hundido', clue: 'Lo ya gastado no se recupera: solo cuenta lo que viene.', cases: ['Sigues viendo la película mala porque ya pagaste la entrada.', 'El proyecto no sirve, pero «ya invertimos dos años».', 'Comes de más porque el bufé ya está pagado.', 'Reparas otra vez el auto viejo por todo lo que ya le metiste.'] },
      { slug: 'sesgo-de-confirmacion', label: 'Confirmación', clue: 'Se buscan pruebas a favor y se dejan de lado las que contradicen.', cases: ['Solo lees noticias que te dan la razón.', 'Tras decidir comprarlo, buscas únicamente reseñas buenas.', 'Recuerdas las veces que acertó tu corazonada, no las que falló.', 'Crees que es culpable e interpretas todo lo que hace como prueba.'] },
      { slug: 'aversion-a-la-perdida', label: 'Aversión a la pérdida', clue: 'Perder duele más de lo que alegra ganar lo mismo.', cases: ['Rechazas una moneda que da 120 o quita 100.', 'No vendes la acción en rojo para no aceptar que perdiste.', '«Evita perder 50» te mueve más que «gana 50».', 'Pides más por tu taza de lo que pagarías por una igual.'] },
      { slug: 'prueba-social', label: 'Prueba social', clue: 'Se toma lo que hacen los demás como prueba de que es lo correcto.', cases: ['Entras al restaurante lleno y evitas el vacío.', '«El 80 % de tus vecinos ya recicla», y empiezas a reciclar.', 'Nadie ayuda porque nadie más está ayudando.', 'Compras el libro por el cartel «el más vendido».'] },
      { slug: 'tasa-base', label: 'Tasa base', clue: 'Falta mirar qué tan frecuente es el caso antes de juzgar los detalles.', cases: ['Tímido y ordenado: ¿bibliotecario? Hay muchos más vendedores.', 'La prueba da positivo, pero la enfermedad es rarísima.', 'Antes de abrir, miras cuántos restaurantes cierran el primer año.', 'Crees que tu obra acabará a tiempo; casi ninguna parecida lo hizo.'] },
      { slug: 'regresion-a-la-media', label: 'Regresión a la media', clue: 'Tras un resultado extremo, lo normal es que el siguiente se acerque al promedio.', cases: ['Tras su mejor temporada, el jugador vuelve a lo normal.', 'Lo regañan tras su peor día y al siguiente mejora solo.', 'Tomas algo en el peor día del resfriado y al otro estás mejor.', 'Los hijos de padres altísimos suelen ser algo más bajos.'] },
    ],
  },
]

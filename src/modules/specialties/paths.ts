import { adultArea } from '@/content/adult'

// Ruta de diez niveles de cada especialización. La de Estrategia (teoría de juegos) vive en curriculum.json.
export const PATH_LEVELS = 10

/** Un libro entero, o la parte `part` de `of` cuando se reparte entre dos niveles. */
export interface Reading {
  book: string
  part?: 1 | 2
  /** Un solo capítulo, por su posición, cuando un libro da un nivel por capítulo. */
  chapter?: number
}
export interface PathLevel {
  title: string
  goal: string
  /** Prueba práctica con la que se cierra el nivel. */
  challenge: string
  readings: Reading[]
}

const L = (title: string, goal: string, challenge: string, ...books: string[]): PathLevel => ({
  title, goal, challenge,
  readings: books.map((b) => {
    const [book, part] = b.split(':')
    return part ? { book, part: Number(part) as 1 | 2 } : { book }
  }),
})

export const PATHS: Record<string, readonly PathLevel[]> = {
  influencia: [
    L('Conectar', 'Reconocer qué conversación está teniendo la otra persona y entrar en ella.', 'En tres conversaciones de esta semana, anota si la otra persona quería ayuda, desahogo o cercanía. Comprueba si acertaste preguntándole.', 'supercommunicators'),
    L('Negociar sin pelear', 'Separar a la persona del problema y buscar intereses detrás de las posturas.', 'Toma un desacuerdo real. Escribe la postura y el interés de cada lado, y propón dos soluciones que sirvan a los dos.', 'getting-to-yes'),
    L('Empatía táctica', 'Usar escucha, etiquetas y preguntas para que el otro se abra.', 'En una negociación pequeña, usa dos etiquetas y tres preguntas que empiecen por «cómo» o «qué». Anota qué información nueva salió.', 'never-split-the-difference:1'),
    L('Cerrar el trato', 'Fijar el ancla, ceder con un plan y descubrir lo que el otro calla.', 'Prepara en una página tu próxima negociación: meta, límite, tres cesiones cada vez más pequeñas y dos cosas que aún no sabes del otro.', 'never-split-the-difference:2'),
    L('Principios de persuasión', 'Reconocer los atajos que mueven a decir que sí.', 'Durante una semana, anota cinco intentos de influirte y el atajo que usaban.', 'influence:1'),
    L('Persuadir con honestidad', 'Usar esos atajos sin engañar y defenderte cuando los usan contra ti.', 'Aplica un principio con honestidad en una petición real. Escribe qué dirías si la otra persona supiera que lo usaste.', 'influence:2'),
    L('Preparar la conversación difícil', 'Saber qué quieres de verdad y crear un ambiente seguro antes de hablar.', 'Elige la conversación que llevas tiempo evitando. Escribe los hechos, la historia que te cuentas y lo que quieres lograr.', 'crucial-conversations:1'),
    L('Tener la conversación difícil', 'Hablar de lo que importa sin atacar ni callar, y terminar con un acuerdo.', 'Ten esa conversación. Al final deja escrito quién hace qué y para cuándo.', 'crucial-conversations:2'),
    L('Construir poder', 'Entender cómo se gana y se pierde influencia dentro de una organización.', 'Dibuja el mapa real de poder de tu organización: quién decide, quién bloquea y de quién dependen.', 'power-pfeffer'),
    L('Leer a los que mandan', 'Ver de qué apoyos depende quien manda y qué límites pones tú.', 'Elige a un líder y cuenta cuántas personas necesita para seguir en su puesto. Fija tres límites que no cruzarás para subir.', 'dictators-handbook'),
  ],
  mando: [
    L('Crear confianza', 'Construir un equipo donde se pueda hablar, discrepar y pedir ayuda.', 'En la próxima reunión admite un error propio y pide una objeción a tu idea. Agradece la primera que llegue.', 'five-dysfunctions'),
    L('Decir la verdad con cariño', 'Dar y pedir retroalimentación clara sin destruir la relación.', 'Pide a alguien una crítica sobre tu trabajo y da a otra persona una observación concreta el mismo día en que ocurra.', 'radical-candor'),
    L('El primer cargo', 'Pasar de hacer el trabajo a lograr que otros lo hagan bien.', 'Haz una reunión individual con cada persona a tu cargo, o con tres colegas, y termina cada una con un compromiso tuyo.', 'managers-path:1'),
    L('Dirigir a quienes dirigen', 'Pasar de un equipo a varios, sin perder de vista el trabajo.', 'Escribe qué dejarías de hacer si mañana tuvieras dos equipos, y enséñale hoy una de esas tareas a otra persona.', 'managers-path:2'),
    L('Motivar de verdad', 'Dar autonomía, maestría y propósito en lugar de solo premios.', 'Elige una tarea que controlas de más. Entrega el resultado esperado y deja que la persona decida cómo.', 'drive'),
    L('Producir más con el equipo', 'Medir el resultado del grupo y actuar donde tu hora rinde más.', 'Escribe las tres actividades con más efecto en tu equipo. Dedícales la mitad de tu próxima semana.', 'high-output-management'),
    L('Repartir el mando', 'Llevar la decisión a quien tiene la información.', 'Durante una semana, pide que te digan «tengo la intención de…» en lugar de pedir permiso.', 'turn-the-ship-around'),
    L('Liderar sin cargo', 'Mover una organización con criterio, escritura y alianzas.', 'Escribe un documento de una página que resuelva una discusión pendiente y consigue tres apoyos antes de presentarlo.', 'staff-engineer'),
    L('Diseñar la organización', 'Dar forma a los equipos para que el trabajo fluya.', 'Dibuja los equipos y sus dependencias. Quita o aclara la dependencia que más retrasos causa.', 'team-topologies'),
    L('Medir y entregar mejor', 'Saber qué prácticas hacen que un equipo entregue rápido y sin romper cosas.', 'Mide cuánto tarda un cambio tuyo en llegar a quien lo usa y cuántos fallan. Mejora una sola causa durante un mes.', 'accelerate'),
  ],
  juicio: [
    L('Pensar en apuestas', 'Separar la calidad de una decisión de su resultado.', 'Anota cinco decisiones con tu porcentaje de confianza y el motivo. Revísalas en un mes.', 'thinking-in-bets'),
    L('Conocer los sesgos', 'Saber cuándo tu intuición te engaña.', 'Escoge tres sesgos que hayas visto en ti esta semana y escribe una defensa concreta para cada uno.', 'thinking-fast-and-slow:1'),
    L('Riesgo y exceso de confianza', 'Ver cómo decidimos ante ganancias, pérdidas y pronósticos demasiado seguros.', 'Busca una decisión que tomaste por miedo a perder. Escríbela otra vez como ganancia y mira si eliges lo mismo.', 'thinking-fast-and-slow:2'),
    L('Pronosticar', 'Hacer predicciones medibles y corregirlas.', 'Haz diez pronósticos con fecha y porcentaje. Al vencer, calcula tu puntaje de Brier.', 'superforecasting'),
    L('Reducir el ruido', 'Lograr que casos iguales reciban juicios iguales.', 'Pide a dos personas que evalúen por separado el mismo caso con los mismos criterios. Compara antes de hablar.', 'noise:1'),
    L('Juzgar con método', 'Poner orden en los juicios repetidos: criterios separados, escalas y opiniones independientes.', 'Escribe un protocolo de una página para una evaluación que repites y úsalo tres veces.', 'noise:2'),
    L('Incentivos y precios', 'Leer lo que mueve a la gente detrás de precios y reglas.', 'Elige una regla de tu trabajo y escribe qué premia de verdad. Propón un cambio pequeño.', 'undercover-economist'),
    L('Ver el sistema', 'Reconocer niveles, flujos, ciclos y retrasos.', 'Dibuja los ciclos de un problema que siempre vuelve y marca dónde está el retraso.', 'thinking-in-systems:1'),
    L('Cambiar el sistema', 'Evitar las trampas comunes y encontrar dónde un cambio pequeño rinde más.', 'Actúa sobre un solo punto de palanca de tu dibujo y mide un mes.', 'thinking-in-systems:2'),
    L('Reglas simples para decidir', 'Saber cuándo dejar de buscar, qué hacer primero y cuándo pensar menos.', 'Usa la regla del 37 % o una fecha tope en una búsqueda real, y anota si decidiste antes y mejor.', 'algorithms-to-live-by'),
  ],
  palabra: [
    L('Encontrar el núcleo', 'Reducir una idea a lo esencial y hacerla sorprendente y concreta.', 'Explica tu proyecto en una frase de menos de quince palabras. Pide a alguien que la repita al día siguiente.', 'made-to-stick:1'),
    L('Que se crea y se recuerde', 'Dar credibilidad, emoción y forma de historia a un mensaje.', 'Reescribe un mensaje que falló con una prueba que cualquiera pueda comprobar.', 'made-to-stick:2'),
    L('Ordenar las ideas', 'Empezar por la conclusión y sostenerla con grupos claros.', 'Convierte un correo largo en una conclusión y tres apoyos. Que se entienda leyendo solo el principio.', 'the-pyramid-principle:1'),
    L('Que la estructura se vea', 'Resumir de verdad y mostrar el orden en títulos, párrafos y láminas.', 'Toma un informe tuyo y cambia cada título por la idea que defiende. Que se entienda leyendo solo los títulos.', 'the-pyramid-principle:2'),
    L('Escribir limpio', 'Quitar lo que sobra y decir lo que piensas.', 'Toma una página tuya y recórtala a la mitad sin perder ninguna idea.', 'on-writing-well:1'),
    L('Escribir sobre cualquier cosa', 'Llevar la claridad a informes, personas y temas técnicos.', 'Explica un tema técnico de tu trabajo en 300 palabras para alguien que no lo conoce.', 'on-writing-well:2'),
    L('Persuadir: las tres apelaciones', 'Combinar carácter, emoción y razón, y elegir el tiempo verbal del debate.', 'En una discusión, pasa de la culpa a la decisión: pregunta qué conviene hacer ahora.', 'thank-you-for-arguing:1'),
    L('Persuadir: ataque y defensa', 'Detectar trampas, elegir el momento y responder con aplomo.', 'Analiza un discurso o anuncio y nombra cinco recursos que usa.', 'thank-you-for-arguing:2'),
    L('Preparar una charla', 'Llevar una sola idea a la mente de quien escucha, con ejemplos y sin trampas.', 'Escribe tu idea en menos de quince palabras y el camino de tres pasos que lleva a ella.', 'ted-talks:1'),
    L('Hablar en público', 'Ensayar, abrir, cerrar y estar tranquilo en el escenario.', 'Da una charla de cinco minutos con una única idea. Grábala y corrige una cosa.', 'ted-talks:2'),
  ],
  capital: [
    L('Tu relación con el dinero', 'Entender suerte, suficiencia, tiempo y libertad.', 'Escribe qué cantidad y qué vida te bastarían, y calcula cuántos meses de libertad tienes ahorrados.', 'psychology-of-money:1'),
    L('Un plan razonable', 'Construir un plan con margen que puedas mantener.', 'Escribe tu plan en una página: ahorro, margen, plazo y qué harás en una caída.', 'psychology-of-money:2'),
    L('Leer los números', 'Entender el estado de resultados, el balance y el efectivo.', 'Consigue las cuentas públicas de una empresa y explica en cinco líneas si gana dinero y si lo cobra.', 'financial-intelligence:1'),
    L('Usar los números', 'Comparar con razones, evaluar una inversión y cuidar el efectivo.', 'Calcula tres razones de una empresa en dos años seguidos y explica qué cambió.', 'financial-intelligence:2'),
    L('Los mercados y el azar', 'Saber por qué es tan difícil ganarle al mercado.', 'Compara el costo anual de dos fondos parecidos y calcula su efecto en veinte años.', 'a-random-walk-down-wall-street:1'),
    L('Repartir y esperar', 'Combinar inversiones según tu plazo y no estorbarte a ti mismo.', 'Haz la lista previa: fondo de emergencia, seguros, deudas caras y metas con fecha. Marca qué te falta.', 'a-random-walk-down-wall-street:2'),
    L('Invertir, no especular', 'Distinguir inversión de especulación y conocer tu perfil.', 'Escribe tu propia definición de inversión y revisa con ella tres decisiones pasadas.', 'the-intelligent-investor:1'),
    L('Valor y margen', 'Analizar con prudencia y tratar al mercado como a un socio cambiante.', 'Analiza una empresa solo con datos públicos y calcula a qué precio tendrías margen. Es un ejercicio, no una compra.', 'the-intelligent-investor:2'),
    L('Ventajas que duran', 'Reconocer los siete poderes de un negocio.', 'Escoge tres empresas que conozcas y nombra su poder, o admite que no lo tienen.', '7-powers'),
    L('Crear algo nuevo', 'Buscar un secreto y empezar por un mercado pequeño.', 'Escribe una verdad importante en la que casi nadie coincida contigo y qué negocio saldría de ella.', 'zero-to-one'),
  ],
  mente: [
    L('Aprender de verdad', 'Cambiar releer por recordar, espaciar y mezclar.', 'Estudia un tema tres veces en dos semanas, siempre de memoria antes de mirar.', 'make-it-stick:1'),
    L('Vencer la ilusión de saber', 'Medir lo que sabes y aprender como adulto.', 'Predice tu nota en una prueba sobre un capítulo, hazla y compara.', 'make-it-stick:2'),
    L('Entender tu atención', 'Ver por qué cada distracción pide otra y poner barreras a tiempo.', 'Anota una semana cuándo buscas tu mayor distracción y qué sentías justo antes. Después pon una barrera real entre tú y ella durante un mes.', 'dopamine-nation:1'),
    L('Recuperar el control', 'Cambiar placer rápido por esfuerzo que deja bienestar, y contar la verdad de lo que haces.', 'Haz cada día algo pequeño que cueste, como caminar rápido o leer diez minutos sin teléfono. Cuéntale a alguien, tal como es, cómo te va.', 'dopamine-nation:2'),
    L('Trabajo profundo', 'Reservar horas sin distracción para lo valioso.', 'Haz cinco bloques de 90 minutos esta semana, sin teléfono ni correo.', 'deep-work'),
    L('Hábitos: empezar', 'Hacer que la señal sea visible y la acción fácil.', 'Diseña un hábito de dos minutos unido a algo que ya haces. Mantenlo catorce días.', 'atomic-habits:1'),
    L('Hábitos: sostener', 'Hacer que el hábito satisfaga y siga vivo cuando aburre.', 'Pon un registro a la vista y aplica la regla de no fallar dos veces seguidas durante un mes.', 'atomic-habits:2'),
    L('El arte de la memoria', 'Convertir datos en imágenes y lugares.', 'Construye un palacio de memoria con diez conceptos de esta guía y recítalos al día siguiente.', 'moonwalking-with-einstein'),
    L('Práctica deliberada', 'Entrenar en el borde de tu capacidad con respuesta inmediata.', 'Divide una habilidad en partes, elige la más débil y entrénala diez sesiones cortas.', 'peak:1'),
    L('Camino a la maestría', 'Sostener años de práctica y crear representaciones mentales.', 'Diseña un plan de seis meses con maestro o modelo, meta medible y revisión mensual.', 'peak:2'),
  ],
  logica: [
    L('Argumentos cortos', 'Separar premisas y conclusión, y apoyar con ejemplos y fuentes.', 'Reescribe tres opiniones tuyas como premisas y conclusión. Marca la premisa más débil.', 'rulebook-for-arguments:1'),
    L('Argumentos largos', 'Construir, revisar y debatir una propuesta completa.', 'Escribe una propuesta de una página con objeciones reales y respóndelas.', 'rulebook-for-arguments:2'),
    L('Resolver problemas', 'Entender, planear, ejecutar y revisar.', 'Resuelve un problema difícil escribiendo las cuatro fases. Al final busca un segundo camino.', 'how-to-solve-it'),
    L('Lógica formal: enunciados', 'Traducir frases a símbolos y comprobar si algo se sigue.', 'Traduce una cláusula de un contrato y comprueba con una tabla de verdad cuándo se cumple.', 'forall-x:1'),
    L('Lógica formal: demostrar', 'Usar cuantificadores y probar paso a paso.', 'Demuestra una conclusión con «todos» y «algunos» sin saltarte ningún paso.', 'forall-x:2'),
    L('Probabilidad: contar y condicionar', 'Calcular con dudas y actualizar con evidencia.', 'Calcula con números la probabilidad real detrás de una prueba positiva.', 'introduction-to-probability:1'),
    L('Probabilidad: variables y esperanza', 'Describir el azar con distribuciones y promedios.', 'Simula mil veces un juego sencillo y compara el resultado con el cálculo.', 'introduction-to-probability:2'),
    L('Leer datos', 'Describir datos sin engañar ni dejarte engañar.', 'Encuentra una estadística en las noticias y reescríbela en frecuencias naturales.', 'the-art-of-statistics:1'),
    L('Inferir de los datos', 'Pasar de la muestra a la población con su margen de error.', 'Lee un estudio y anota tamaño, comparación, incertidumbre y qué no demuestra.', 'the-art-of-statistics:2'),
    L('Causas', 'Distinguir ver, hacer e imaginar.', 'Dibuja el diagrama causal de un problema de tu trabajo e identifica un factor que confunde.', 'the-book-of-why'),
  ],
  historia: [
    L('Ganar antes de pelear', 'Calcular, medir costos y vencer sin choque.', 'Contesta las siete preguntas de Sun Tzu para los dos lados de un conflicto tuyo.', 'art-of-war:1'),
    L('Terreno, ánimo e información', 'Leer señales y elegir dónde actuar.', 'Lista tres señales tempranas de un proyecto en peligro y vigílalas un mes.', 'art-of-war:2'),
    L('El realismo del poder', 'Ver cómo se conserva el poder, con ojo crítico.', 'Elige un consejo de Maquiavelo. Escribe cuándo funciona, qué cuesta y por qué lo usarías o no.', 'the-prince'),
    L('Miedo, honor e interés', 'Entender cómo una rivalidad se vuelve guerra.', 'Clasifica los motivos de una disputa actual en miedo, honor e interés.', 'peloponnesian-war:1'),
    L('Cómo cae una potencia', 'Reconocer exceso de confianza y desgaste.', 'Busca en tu organización una expedición a Sicilia: un proyecto grande, lejano y mal calculado.', 'peloponnesian-war:2'),
    L('Guerra y política', 'Unir medios y fines, y contar con la fricción.', 'Escribe el fin político de tu proyecto y qué fricción esperas. Ajusta los medios.', 'on-war:1'),
    L('Defensa, ataque y centro', 'Encontrar el centro de gravedad y el punto de culminación.', 'Identifica el centro de gravedad de un problema y retira esfuerzo de todo lo demás.', 'on-war:2'),
    L('Diplomacia', 'Leer el equilibrio de poder y negociar entre Estados.', 'Resume un conflicto internacional actual por intereses, equilibrio y legitimidad.', 'diplomacy:1'),
    L('Ceder, resistir o parar', 'Saber cuándo ceder calma, cuándo empeora las cosas y cómo poner fin a un compromiso.', 'Elige un compromiso tuyo que crece sin un final claro. Escribe la meta, el límite y qué te haría salir.', 'diplomacy:2'),
    L('Una historia de la estrategia', 'Comparar las grandes escuelas y elegir la tuya.', 'Escribe tu propia definición de estrategia en una página, con tres ejemplos de esta ruta.', 'strategy-a-history'),
  ],
  ...(adultArea ? { [adultArea.specialty.id]: adultArea.path } : {}),
}

/** Capítulos que tocan en esta lectura. Repartido en dos, la primera mitad se lleva el impar. */
export function chaptersOf<T>(chapters: readonly T[], r: Reading): T[] {
  if (r.chapter) return chapters.slice(r.chapter - 1, r.chapter)
  if (!r.part) return [...chapters]
  const half = Math.ceil(chapters.length / 2)
  return r.part === 1 ? chapters.slice(0, half) : chapters.slice(half)
}

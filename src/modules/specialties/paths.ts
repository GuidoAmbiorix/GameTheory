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
    L('Empatía táctica', 'Usar escucha, etiquetas y preguntas para que el otro se abra.', 'En una negociación pequeña, usa dos etiquetas y tres preguntas que empiecen por «cómo» o «qué». Anota qué información nueva salió.', 'never-split-the-difference'),
    L('Principios de persuasión', 'Reconocer los atajos que mueven a decir que sí y preparar el momento antes de pedir.', 'Durante una semana, anota cinco intentos de influirte y el principio que usaban. Aplica uno con honestidad.', 'influence', 'pre-suasion'),
    L('Conversaciones difíciles', 'Hablar de lo que importa sin atacar ni callar.', 'Ten la conversación que llevas tiempo evitando. Prepara antes los hechos, lo que sientes y lo que quieres lograr.', 'crucial-conversations', 'difficult-conversations'),
    L('El trato diario', 'Ganar buena voluntad con interés sincero y pequeños gestos.', 'Durante siete días, haz un reconocimiento concreto y verdadero al día. Observa qué cambia.', 'how-to-win-friends'),
    L('Negociar con preparación', 'Conocer tu estilo, tus metas y tu palanca antes de sentarte.', 'Prepara por escrito tu próxima negociación: meta, límite, normas a tu favor y necesidades del otro.', 'bargaining-for-advantage'),
    L('Diseñar el trato', 'Cambiar quién negocia, qué se negocia y en qué orden.', 'Dibuja el mapa de las partes de un acuerdo importante y decide con quién hablar primero.', '3-d-negotiation'),
    L('Leer a las personas', 'Ver motivos, envidias y máscaras, empezando por las propias.', 'Elige una reacción tuya que se repite. Descríbela sin justificarte y decide qué harás la próxima vez.', 'the-laws-of-human-nature'),
    L('Leer el poder', 'Entender cómo se gana, se conserva y se abusa del poder, y cómo defenderse.', 'Dibuja el mapa real de poder de tu organización: quién decide, quién bloquea y de quién dependen. Fija tres límites que no cruzarás.', 'power-pfeffer', '48-laws-of-power', 'dictators-handbook'),
  ],
  mando: [
    L('Gobernarte primero', 'Saber a dónde va tu tiempo y qué contribución se espera de ti.', 'Registra tu tiempo durante una semana. Elimina una actividad, delega otra y reserva dos bloques largos.', 'the-effective-executive'),
    L('Crear confianza', 'Construir un equipo donde se pueda hablar, discrepar y pedir ayuda.', 'En la próxima reunión admite un error propio y pide una objeción a tu idea. Agradece la primera que llegue.', 'five-dysfunctions', 'the-culture-code'),
    L('Decir la verdad con cariño', 'Dar y pedir retroalimentación clara sin destruir la relación.', 'Pide a alguien una crítica sobre tu trabajo y da a otra persona una observación concreta el mismo día en que ocurra.', 'radical-candor'),
    L('El primer cargo', 'Pasar de hacer el trabajo a lograr que otros lo hagan bien.', 'Haz una reunión individual con cada persona a tu cargo, o con tres colegas, y termina cada una con un compromiso tuyo.', 'managers-path'),
    L('Motivar de verdad', 'Dar autonomía, maestría y propósito en lugar de solo premios.', 'Elige una tarea que controlas de más. Entrega el resultado esperado y deja que la persona decida cómo.', 'drive'),
    L('Producir más con el equipo', 'Medir el resultado del grupo y actuar donde tu hora rinde más.', 'Escribe las tres actividades con más efecto en tu equipo. Dedícales la mitad de tu próxima semana.', 'high-output-management'),
    L('Repartir el mando', 'Llevar la decisión a quien tiene la información.', 'Durante una semana, pide que te digan «tengo la intención de…» en lugar de pedir permiso.', 'turn-the-ship-around', 'multipliers'),
    L('Liderar sin cargo', 'Mover una organización con criterio, escritura y alianzas.', 'Escribe un documento de una página que resuelva una discusión pendiente y consigue tres apoyos antes de presentarlo.', 'staff-engineer'),
    L('Diseñar la organización', 'Dar forma a los equipos para que el trabajo fluya.', 'Dibuja los equipos y sus dependencias. Quita o aclara la dependencia que más retrasos causa.', 'team-topologies', 'elegant-puzzle', 'accelerate'),
    L('Cuando no hay salida fácil', 'Decidir y comunicar en crisis, despidos y malas noticias.', 'Escribe cómo darías hoy la peor noticia posible de tu proyecto: hechos, motivo, qué harás y qué necesitas.', 'the-hard-thing-about-hard-things'),
  ],
  juicio: [
    L('Pensar en apuestas', 'Separar la calidad de una decisión de su resultado.', 'Anota cinco decisiones con tu porcentaje de confianza y el motivo. Revísalas en un mes.', 'thinking-in-bets'),
    L('Mentalidad de explorador', 'Querer ver lo que hay, aunque no te convenga.', 'Busca el mejor argumento contra una opinión que defiendes y exponlo hasta que alguien contrario lo dé por bueno.', 'the-scout-mindset'),
    L('Conocer los sesgos', 'Saber cuándo tu intuición te engaña.', 'Escoge tres sesgos que hayas visto en ti esta semana y escribe una defensa concreta para cada uno.', 'thinking-fast-and-slow'),
    L('Decidir con método', 'Ampliar opciones, probar supuestos y prepararte para fallar.', 'Toma una decisión de «sí o no» y conviértela en al menos tres opciones. Prueba una en pequeño.', 'decisive'),
    L('Respetar el azar', 'Distinguir habilidad de suerte y ver lo que no sobrevivió.', 'Elige un éxito que admires y escribe qué parte pudo ser suerte y cuántos fracasaron haciendo lo mismo.', 'fooled-by-randomness'),
    L('Pronosticar', 'Hacer predicciones medibles y corregirlas.', 'Haz diez pronósticos con fecha y porcentaje. Al vencer, calcula tu puntaje de Brier.', 'superforecasting'),
    L('Reducir el ruido', 'Lograr que casos iguales reciban juicios iguales.', 'Pide a dos personas que evalúen por separado el mismo caso con los mismos criterios. Compara antes de hablar.', 'noise'),
    L('Intuición y análisis', 'Saber cuándo confiar en la experiencia y cuándo contrastar hipótesis.', 'Ante un problema confuso, escribe cuatro hipótesis y busca la prueba que descarte más de una.', 'sources-of-power', 'psychology-of-intelligence-analysis'),
    L('Incentivos y entorno', 'Leer precios e incentivos y diseñar opciones que ayuden a elegir bien.', 'Cambia el entorno de una decisión que repites para que lo bueno sea lo más fácil. Mide dos semanas.', 'undercover-economist', 'nudge'),
    L('Sistemas y algoritmos', 'Ver ciclos, retrasos y reglas simples detrás de problemas complejos.', 'Dibuja los ciclos de un problema que siempre vuelve y actúa sobre un solo punto de palanca.', 'thinking-in-systems', 'algorithms-to-live-by'),
  ],
  palabra: [
    L('Encontrar el núcleo', 'Reducir una idea a lo esencial y hacerla sorprendente y concreta.', 'Explica tu proyecto en una frase de menos de quince palabras. Pide a alguien que la repita al día siguiente.', 'made-to-stick:1'),
    L('Que se crea y se recuerde', 'Dar credibilidad, emoción y forma de historia a un mensaje.', 'Reescribe un mensaje que falló con una prueba que cualquiera pueda comprobar.', 'made-to-stick:2'),
    L('Ordenar las ideas', 'Empezar por la conclusión y sostenerla con grupos claros.', 'Convierte un correo largo en una conclusión y tres apoyos. Que se entienda leyendo solo el principio.', 'the-pyramid-principle'),
    L('Escribir limpio', 'Quitar lo que sobra y decir lo que piensas.', 'Toma una página tuya y recórtala a la mitad sin perder ninguna idea.', 'on-writing-well:1'),
    L('Escribir sobre cualquier cosa', 'Llevar la claridad a informes, personas y temas técnicos.', 'Explica un tema técnico de tu trabajo en 300 palabras para alguien que no lo conoce.', 'on-writing-well:2'),
    L('El estilo que muestra', 'Escribir para un lector que mira contigo, sin jerga ni niebla.', 'Pide a alguien de fuera que subraye lo que no entiende en un texto tuyo. Corrige solo eso.', 'the-sense-of-style'),
    L('Persuadir: las tres apelaciones', 'Combinar carácter, emoción y razón, y elegir el tiempo verbal del debate.', 'En una discusión, pasa de la culpa a la decisión: pregunta qué conviene hacer ahora.', 'thank-you-for-arguing:1'),
    L('Persuadir: ataque y defensa', 'Detectar trampas, elegir el momento y responder con aplomo.', 'Analiza un discurso o anuncio y nombra cinco recursos que usa.', 'thank-you-for-arguing:2'),
    L('La fuente: Aristóteles', 'Entender la teoría de la que nacen las demás.', 'Prepara el mismo argumento para tres públicos distintos cambiando solo el enfoque.', 'rhetoric'),
    L('Hablar en público', 'Llevar una sola idea a la mente de quien escucha.', 'Da una charla de cinco minutos con una única idea. Grábala y corrige una cosa.', 'ted-talks'),
  ],
  capital: [
    L('Tu relación con el dinero', 'Entender suerte, suficiencia, tiempo y libertad.', 'Escribe qué cantidad y qué vida te bastarían, y calcula cuántos meses de libertad tienes ahorrados.', 'psychology-of-money:1'),
    L('Un plan razonable', 'Construir un plan con margen que puedas mantener.', 'Escribe tu plan en una página: ahorro, margen, plazo y qué harás en una caída.', 'psychology-of-money:2'),
    L('Leer los números', 'Entender el estado de resultados, el balance y el efectivo.', 'Consigue las cuentas públicas de una empresa y explica en cinco líneas si gana dinero y si lo cobra.', 'financial-intelligence'),
    L('Los mercados y el azar', 'Saber por qué es tan difícil ganarle al mercado.', 'Compara el costo anual de dos fondos parecidos y calcula su efecto en veinte años.', 'a-random-walk-down-wall-street'),
    L('Invertir, no especular', 'Distinguir inversión de especulación y conocer tu perfil.', 'Escribe tu propia definición de inversión y revisa con ella tres decisiones pasadas.', 'the-intelligent-investor:1'),
    L('Valor y margen', 'Analizar con prudencia y tratar al mercado como a un socio cambiante.', 'Analiza una empresa solo con datos públicos y calcula a qué precio tendrías margen. Es un ejercicio, no una compra.', 'the-intelligent-investor:2'),
    L('Riesgo y ciclos', 'Pensar en segundo nivel y reconocer en qué punto del ciclo estás.', 'Elige una noticia económica y escribe qué cree la mayoría y qué tendría que ser cierto para que se equivoque.', 'the-most-important-thing'),
    L('Ventajas que duran', 'Reconocer los siete poderes de un negocio.', 'Escoge tres empresas que conozcas y nombra su poder, o admite que no lo tienen.', '7-powers'),
    L('Crear algo nuevo', 'Buscar un secreto y empezar por un mercado pequeño.', 'Escribe una verdad importante en la que casi nadie coincida contigo y qué negocio saldría de ella.', 'zero-to-one'),
    L('Sabiduría práctica', 'Unir modelos de muchas disciplinas para no engañarte.', 'Haz tu lista de comprobación de diez modelos y úsala en una decisión real.', 'poor-charlies-almanack'),
  ],
  mente: [
    L('Aprender de verdad', 'Cambiar releer por recordar, espaciar y mezclar.', 'Estudia un tema tres veces en dos semanas, siempre de memoria antes de mirar.', 'make-it-stick:1'),
    L('Vencer la ilusión de saber', 'Medir lo que sabes y aprender como adulto.', 'Predice tu nota en una prueba sobre un capítulo, hazla y compara.', 'make-it-stick:2'),
    L('Pensar enfocado y difuso', 'Alternar concentración y descanso para resolver lo difícil.', 'Ataca un problema 25 minutos, camina sin teléfono y vuelve. Anota cuándo apareció la idea.', 'a-mind-for-numbers'),
    L('Hábitos: empezar', 'Hacer que la señal sea visible y la acción fácil.', 'Diseña un hábito de dos minutos unido a algo que ya haces. Mantenlo catorce días.', 'atomic-habits:1'),
    L('Hábitos: sostener', 'Hacer que el hábito satisfaga y siga vivo cuando aburre.', 'Pon un registro a la vista y aplica la regla de no fallar dos veces seguidas durante un mes.', 'atomic-habits:2'),
    L('Entender tu atención', 'Conocer tus ritmos y lo que te interrumpe.', 'Anota durante tres días cada interrupción y si vino de fuera o de ti. Protege tu mejor hora.', 'attention-span'),
    L('Trabajo profundo', 'Reservar horas sin distracción para lo valioso.', 'Haz cinco bloques de 90 minutos esta semana, sin teléfono ni correo.', 'deep-work'),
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
    L('La aproximación indirecta', 'Desequilibrar antes de golpear.', 'Busca un camino indirecto hacia un objetivo bloqueado y pruébalo una semana.', 'strategy-liddell-hart'),
    L('Diplomacia', 'Leer el equilibrio de poder y negociar entre Estados.', 'Resume un conflicto internacional actual por intereses, equilibrio y legitimidad.', 'diplomacy'),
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

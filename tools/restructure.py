# Reorganiza la especialización en 6 niveles: actualiza books-meta, los libros ya publicados, el catálogo y el currículo.
import json, io, glob

def R(p):
    return json.load(io.open(p, encoding='utf-8'))

def W(p, d):
    io.open(p, 'w', encoding='utf-8').write(json.dumps(d, ensure_ascii=False, indent=1))

def case(title, text):
    return dict(title=title, text=text)

LEVELS = [
    dict(title="Decidir y anticipar", subtitle="Decisiones con incertidumbre y pensamiento estratégico intuitivo",
         books=["thinking-in-bets", "art-of-strategy", "thinking-strategically", "superforecasting"],
         intro="Empiezas por lo más útil y menos técnico: decidir bien cuando hay incertidumbre (Duke), anticipar a los demás (Dixit y Nalebuff) y pronosticar con método (Tetlock). Todo lo que sigue se apoya en estas tres habilidades.",
         outcomes=["Separar la calidad de una decisión de su resultado",
                   "Razonar hacia adelante y hacia atrás en juegos simultáneos y secuenciales",
                   "Reconocer dilemas del prisionero, compromisos y señales en tu entorno",
                   "Hacer pronósticos con tasas base y actualizarlos con evidencia"],
         capstone=dict(title="Proyecto integrador: tu decisión como apuesta y como juego",
                       text="Escoge una decisión pendiente de tu trabajo. Escríbela como apuesta (qué crees, con qué probabilidad, qué te haría cambiar de idea) y como juego (jugadores, opciones, orden, pagos, información). Haz un premortem y un pronóstico numérico de su resultado.",
                       cases=[case("El proyecto que salió mal", "Analiza un proyecto fallido separando mala decisión de mala suerte. ¿Qué sabías entonces? ¿Qué harías distinto con la misma información?"),
                              case("Negociación de alcance", "Modela una negociación de alcance con un área de negocio: quién mueve primero, qué amenazas o promesas son creíbles y qué pasa si nadie cede.")])),
    dict(title="Teoría formal", subtitle="Modelar, calcular equilibrios y razonar con información privada",
         books=["games-of-strategy", "osborne-intro-game-theory", "gibbons-game-theory", "bonanno-game-theory"],
         intro="Formalizas lo que viste por intuición. Dixit, Skeath y Reiley ordenan el campo; Osborne enseña a modelar y calcular; Gibbons aclara los juegos con información incompleta y las señales; Bonanno profundiza en racionalidad, conocimiento común y creencias.",
         outcomes=["Escribir un juego con jugadores, acciones y pagos",
                   "Calcular equilibrios de Nash puros y mixtos y equilibrios perfectos en subjuegos",
                   "Resolver juegos bayesianos y de señales",
                   "Entender conocimiento común, creencias y equilibrio secuencial"],
         capstone=dict(title="Proyecto integrador: del caso al modelo",
                       text="Toma un caso del nivel 1 y escríbelo con notación formal. Encuentra todos sus equilibrios (puros, mixtos, perfectos en subjuegos o bayesianos) y compara la respuesta formal con tu intuición.",
                       cases=[case("Señales en la contratación", "Modela una entrevista técnica como juego de señales: qué tipos de candidato hay, qué le cuesta la señal a cada tipo y cuándo existe un equilibrio separador."),
                              case("Dos equipos y un recurso", "Modela la competencia de dos equipos por un mismo presupuesto como juego simultáneo y calcula su equilibrio.")])),
    dict(title="Cooperación y acción colectiva", subtitle="Los clásicos: compromiso, cooperación, normas y grupos",
         books=["strategy-of-conflict", "evolution-of-cooperation", "complexity-of-cooperation", "logic-of-collective-action", "behavioral-game-theory"],
         intro="Lees las fuentes. Schelling sobre compromiso y coordinación tácita; Axelrod sobre cómo nace la cooperación y cómo surgen normas y alianzas; Olson sobre por qué los grupos grandes no actúan; y la teoría conductual sobre cómo juega la gente real.",
         outcomes=["Usar el compromiso, la coordinación tácita y la amenaza que deja algo al azar",
                   "Diseñar condiciones para que la cooperación surja y se mantenga",
                   "Explicar el problema del polizón y los incentivos selectivos",
                   "Contrastar la predicción teórica con la conducta observada"],
         capstone=dict(title="Proyecto integrador: diseñar la cooperación",
                       text="Escoge un problema de cooperación en tu organización (documentación, guardias, revisiones de código). Diagnostica por qué falla con Olson y Axelrod y diseña reglas, incentivos y normas para que funcione.",
                       cases=[case("La guardia que nadie quiere", "Rediseña la rotación de guardias para que cooperar sea la mejor respuesta, usando sombra del futuro, reciprocidad e incentivos selectivos."),
                              case("El estándar del equipo", "Analiza cómo se impuso (o no) un estándar técnico en tu área con el modelo de normas y metanormas.")])),
    dict(title="Negociación y persuasión", subtitle="Del principio a la técnica",
         books=["getting-to-yes", "never-split-the-difference", "influence"],
         intro="Llevas la teoría a la mesa. Fisher y Ury dan el método de la negociación por principios; Voss, las técnicas de un negociador de rehenes; Cialdini, los atajos mentales que hacen decir sí. Cada técnica se conecta con la información, el compromiso y las señales que ya dominas.",
         outcomes=["Separar personas del problema e intereses de posiciones",
                   "Conocer y mejorar tu MAAN",
                   "Negociar con empatía táctica, preguntas calibradas y un plan de concesiones",
                   "Reconocer y usar con ética los principios de influencia"],
         capstone=dict(title="Proyecto integrador: la negociación que importa",
                       text="Prepara una negociación real: intereses de cada parte, opciones de beneficio mutuo, criterios objetivos, tu MAAN y la del otro, preguntas calibradas y los principios de influencia que pueden usarse a favor o en contra.",
                       cases=[case("Negociar tu ascenso", "Prepara la conversación de ascenso a líder técnico: tu MAAN, tus preguntas calibradas, el ancla, el plan de concesiones de Ackerman y los cisnes negros que podrías descubrir."),
                              case("Proveedor difícil", "Renegocia un contrato con un proveedor usando criterios objetivos y separando la relación del problema.")])),
    dict(title="Comunicación y liderazgo de equipos", subtitle="Conversar, construir equipos y crecer como líder técnico",
         books=["supercommunicators", "five-dysfunctions", "managers-path"],
         intro="Pasas de negociar a liderar. Duhigg enseña a reconocer qué tipo de conversación está ocurriendo; Lencioni, a diagnosticar y arreglar un equipo; Fournier, qué se espera de ti en cada etapa del liderazgo en ingeniería.",
         outcomes=["Identificar si una conversación es práctica, emocional o social y ajustarte",
                   "Construir confianza y conflicto sano en un equipo",
                   "Hacer buenas reuniones uno a uno, delegar y dar retroalimentación",
                   "Entender las etapas del liderazgo técnico y sus retos"],
         capstone=dict(title="Proyecto integrador: tu primer trimestre como líder",
                       text="Escribe el plan de tus primeros 90 días como líder técnico: reuniones uno a uno, diagnóstico del equipo con las cinco disfunciones, acuerdos de comunicación y decisiones que tomarás o delegarás.",
                       cases=[case("El conflicto que nadie dice", "Prepara una conversación difícil con un miembro del equipo usando las tres conversaciones de Duhigg y la pirámide de Lencioni."),
                              case("Correo a la gerencia", "Redacta el reporte de estado de un proyecto en problemas: lo importante primero, sin adornos y con el pedido claro.")])),
    dict(title="Estrategia y poder", subtitle="Estrategia organizacional y política del poder",
         books=["good-strategy-bad-strategy", "power-pfeffer", "48-laws-of-power", "dictators-handbook"],
         intro="Cierras con la organización entera. Rumelt enseña a escribir una estrategia de verdad; Pfeffer, cómo se gana y se pierde poder según la evidencia; Greene cataloga las jugadas del poder con sus límites éticos; Bueno de Mesquita y Smith explican a todo líder por el tamaño de su coalición.",
         outcomes=["Escribir una estrategia con diagnóstico, política guía y acciones coherentes",
                   "Construir poder con redes, reputación y presencia",
                   "Reconocer las jugadas del poder y sus límites éticos",
                   "Analizar cualquier organización por el tamaño de su coalición"],
         capstone=dict(title="Proyecto integrador: la propuesta que se aprueba",
                       text="Prepara una propuesta real para tu organización. Escribe su núcleo estratégico según Rumelt, mapea quién decide y qué necesita cada uno (Pfeffer y Bueno de Mesquita) y planifica cómo construir el apoyo sin cruzar límites éticos.",
                       cases=[case("La mala estrategia del área", "Toma un plan de tu organización lleno de metas y lemas. Reescríbelo con diagnóstico, política guía y acciones coherentes."),
                              case("Mapa de poder", "Dibuja la coalición que sostiene las decisiones técnicas de tu empresa: quiénes son esenciales, quiénes influyentes y qué los motiva.")])),
]

meta = R('tools/books-meta.json')
new = R('tools/new-books-meta.json')
order = 0
place = {}
for li, L in enumerate(LEVELS, 1):
    for s in L['books']:
        order += 1
        place[s] = (li, order)
for s, m in new.items():
    meta[s] = dict(slug=s, **m)
for s, m in meta.items():
    m['level'], m['order'] = place[s]
W('tools/books-meta.json', meta)

# Libros ya publicados: nuevo nivel y orden (sube la versión para que la app los vuelva a sembrar).
for f in glob.glob('src/content/books/*.json'):
    b = R(f)
    lv, od = place[b['slug']]
    if (b['level'], b['order']) != (lv, od):
        b['level'], b['order'], b['version'] = lv, od, b['version'] + 1
        W(f, b)

cur = dict(title="Game Theory",
           intro=f"{order} libros ordenados en {len(LEVELS)} niveles: primero aprendes a decidir y anticipar, luego dominas la teoría formal y sus clásicos sobre cooperación, y después la llevas a la negociación, la comunicación, el liderazgo de equipos, la estrategia y el poder. Cada nivel se apoya en el anterior.",
           levels=[dict(level=i, **L) for i, L in enumerate(LEVELS, 1)])
W('src/content/curriculum.json', cur)

cat = {'art-of-strategy': dict(title='The Art of Strategy', author='Avinash K. Dixit y Barry J. Nalebuff')}
for s, m in sorted(meta.items(), key=lambda kv: kv[1]['order']):
    cat[s] = dict(title=m['title'], author=m['author'])
io.open('src/content/catalog.ts', 'w', encoding='utf-8').write(
    '// Títulos de todos los libros de la especialización, para mostrarlos aunque su contenido todavía no esté cargado.\n'
    'export const catalog: Record<string, { title: string; author: string }> = ' + json.dumps(cat, ensure_ascii=False, indent=2) + '\n')
print('libros:', order)

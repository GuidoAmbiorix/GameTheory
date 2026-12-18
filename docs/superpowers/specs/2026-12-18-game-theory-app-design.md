# Game Theory — diseño de la app

Fecha: 2026-12-18 · Autor del pedido: Guido Ambiorix

## Objetivo

App personal en Vue 3 llamada **Game Theory** para dominar la teoría de juegos a fondo. Reúne resúmenes completos por capítulo de 12 libros, organizados como una especialización de 5 niveles, con ejercicios resueltos, glosario de conceptos enlazados entre libros, progreso, notas y marcadores, todo guardado en una base de datos interna del navegador.

## Decisiones tomadas

| Tema | Decisión |
|---|---|
| Profundidad | Resumen completo por capítulo, en el formato de la guía de *The Art of Strategy* (idea central, "en palabras simples", ideas una por una, lección, "en tu vida", diagramas, caso de estudio, "cómo aplicarlo como líder", lecciones, palabras clave). |
| *Thinking Strategically* | Solo lo que no repite *The Art of Strategy* (su versión posterior). |
| *Games of Strategy* | Sin texto extraíble (PDF solo con índice; visor FlipHTML5 con imágenes). Se arma desde el índice oficial con los conceptos de cada capítulo, marcado en la app como "basado en el temario". |
| Entrega | Solo proyecto Vue (`npm run dev`). No se genera HTML de archivo único. |
| Base de datos | IndexedDB con Dexie. Contenido en JSON dentro del proyecto, sembrado en la DB; progreso, notas y marcadores del usuario en la DB, con exportar/importar respaldo. |
| Práctica | Ejercicios resueltos (enunciado + solución explicada), para ver, sin calificación ni quizzes. |
| Idioma | Español; ejemplos "en tu vida" orientados a un desarrollador senior dominicano que se prepara para líder técnico. |

## Libros y especialización

Archivos fuente en `C:\Users\gamparo\Downloads\`.

**Nivel 1 · Fundamentos intuitivos**
1. *The Art of Strategy* — Dixit & Nalebuff (`bk_adbl_012353.pdf`, 562 p.). Ya resumido en `El Arte de la Estrategia - Capitulo 1.html`; se migra a JSON.
2. *Thinking Strategically* — Dixit & Nalebuff (`Thinking-strategically-…pdf`, 396 p.; la copia "(1)" es idéntica).

**Nivel 2 · Teoría formal**
3. *Games of Strategy*, 3.ª ed. — Dixit, Skeath & Reiley (`DE00418C6C905AA421C43C1257958004CFBE8.pdf`, solo índice).
4. *An Introduction to Game Theory* — Martin J. Osborne (`martin_j-_osborne-…2003.pdf`, 685 p.). Con ejercicios resueltos.
5. *Game Theory*, 3.ª ed. — Giacomo Bonanno (`GT_book.pdf`, 634 p.). Con ejercicios resueltos.

**Nivel 3 · Los clásicos**
6. *The Strategy of Conflict* — Thomas C. Schelling (`Strategy-of-Conflict.pdf`, 394 p.).
7. *The Evolution of Cooperation* — Robert Axelrod (`Axelrod_Robert_The_Evolution_of_Cooperation.pdf`, 243 p.).

**Nivel 4 · Aplicación: negociación, persuasión y estrategia**
8. *Never Split the Difference* — Chris Voss (256 p.).
9. *Influence: The Psychology of Persuasion* — Robert Cialdini (`The Psychology of Persuasion.pdf`, 279 p.).
10. *Good Strategy / Bad Strategy* — Richard Rumelt (246 p.).

**Nivel 5 · Poder y política**
11. *The 48 Laws of Power* — Robert Greene (454 p.). Cada ley analizada con teoría de juegos y su límite ético.
12. *El manual del dictador* — Bruce Bueno de Mesquita (`2013-manual_dictador.pdf`, 375 p., en español).

Elementos de especialización: introducción por nivel (qué se domina y cómo conecta), capstone por nivel (integra los libros del nivel con casos de liderazgo y negociación), y mapa de conceptos entre libros.

## Arquitectura

Proyecto en `C:\Users\gamparo\Projects\GameTheory`, mismo patrón que `C:\Users\gamparo\Projects\ADRAU\Client`: Vue 3 + Vite + TypeScript, Pinia, vue-router, Tailwind 3, PrimeVue 4 (preset Lara), `@vueuse/core`, alias `@` → `src`, módulos en `src/modules/*` con su `routes.ts`. Se agrega `dexie`. Sin TanStack Query, SignalR, OIDC ni axios (no hay servidor).

```
src/
  main.ts · App.vue · assets/
  router/index.ts            junta las rutas de los módulos
  stores/                    layout (tema), progress
  db/
    database.ts              esquema Dexie y tipos
    seed.ts                  siembra/actualiza contenido por versión de libro
    backup.ts                exportar/importar datos del usuario (JSON)
  content/
    schema.ts                tipos y validador del contenido
    curriculum.json          niveles, orden, intros y capstones
    concepts.json            glosario
    books/<slug>.json        un archivo por libro
  modules/
    shared/      componentes de bloques, layout, estados de error/carga
    curriculum/  inicio, mapa de niveles, nivel (intro + capstone)
    library/     biblioteca, libro, lector de capítulo
    concepts/    glosario y página de concepto
    exercises/   ejercicios resueltos
    notes/       notas y marcadores
    search/      búsqueda global
```

### Modelo de contenido (JSON por libro)

- `Book`: `slug`, `title`, `author`, `level`, `order`, `version`, `sourceNote` (p. ej. "basado en el temario"), `intro`, `chapters[]`.
- `Chapter`: `number`, `title`, `centralIdea`, `simple` (explicación sin jerga), `rules[]`, `ideas[]`, `case?`, `leaderChecks[]`, `morals[]`, `keyTerms[]` (slugs de concepto), `exercises[]`.
- `Idea`: `title`, `story`, `simple`, `lesson`, `life`, `crossRef?`, `diagram?`.
- `Diagram` (unión discriminada): `matrix` (filas, columnas, celdas con pagos y marca best/trap), `tree` (raíz y ramas con resultado win/lose/risk), `bars` (etiqueta, valor, porcentaje), `table` (encabezados y filas).
- `Exercise`: `id`, `statement`, `solution` (pasos), `source` (página o número del libro).
- `Concept`: `slug`, `term`, `english?`, `definition`.

El validador (`content/schema.ts`) revisa estructura y referencias (todo `keyTerms` existe en `concepts.json`). El contenido inválido no se siembra y se reporta en consola y en la app.

### Base de datos (Dexie)

| Tabla | Clave | Contenido |
|---|---|---|
| `books` | `slug` | metadatos y `version` |
| `chapters` | `[bookSlug+number]` | capítulo completo |
| `concepts` | `slug` | glosario |
| `conceptLinks` | `++id`, índices `conceptSlug`, `bookSlug` | dónde aparece cada concepto |
| `exercises` | `id`, índice `[bookSlug+chapter]` | ejercicios resueltos |
| `progress` | `[bookSlug+chapter]` | leído, fecha |
| `notes` | `++id`, índices `bookSlug`, `conceptSlug` | texto, fechas |
| `bookmarks` | `++id` | destino y etiqueta |

Siembra: al iniciar, compara la `version` de cada libro en JSON con la de la DB y resiembra solo los libros cambiados, en una transacción. Nunca toca `progress`, `notes` ni `bookmarks`. Respaldo: exporta esas tres tablas a un archivo JSON y lo importa con confirmación dentro de la app.

### Interfaz

- **Inicio:** avance global, nivel actual y "seguir leyendo".
- **Mapa de niveles:** los 5 niveles con libros, progreso, intro y capstone.
- **Libro:** índice de capítulos con estado.
- **Lector:** idea central, en palabras simples, reglas, ideas como tarjetas, diagramas, caso, cómo aplicarlo como líder, lecciones, palabras clave enlazadas, ejercicios resueltos, notas del capítulo y botón "marcar como leído"; navegación anterior/siguiente.
- **Glosario y concepto:** definición y todas sus apariciones por libro.
- **Notas y marcadores. Búsqueda global** en títulos, ideas y conceptos.

Mantiene el lenguaje visual de la guía actual (fichas de color, tarjetas, modo claro/oscuro) con tokens en Tailwind.

### Errores

Si IndexedDB no está disponible o la siembra falla, la app muestra un aviso con la causa y un botón para reintentar o reconstruir el contenido. Un libro con JSON inválido se omite sin bloquear los demás.

## Producción de contenido

1. Extraer el texto de cada PDF por capítulo a archivos de trabajo.
2. Generar el JSON de cada capítulo con agentes en paralelo, siguiendo una especificación común y el esquema del punto anterior. Fieles al libro, en palabras propias, como máximo una cita textual breve por capítulo, sin inventar datos; lo reconstruido se marca.
3. Validar con `schema.ts` antes de incorporar.
4. Migrar *The Art of Strategy* desde la guía HTML existente.

## Fases

1. **Base de la app** con *The Art of Strategy* completo, glosario, progreso, notas, marcadores, respaldo y mapa de niveles.
2. *Thinking Strategically*, Schelling y Axelrod.
3. Osborne, Bonanno y *Games of Strategy*, con ejercicios resueltos.
4. Voss, Cialdini, Rumelt, Greene y Bueno de Mesquita.
5. Intros y capstones por nivel, mapa de conceptos completo y revisión general.

Cada fase cierra con: contenido validado, `vue-tsc` y `vite build` sin errores, y revisión de la app en el navegador.

## Fuera de alcance

Servidor o sincronización entre equipos, cuentas de usuario, quizzes o calificaciones, OCR del visor de FlipHTML5, publicación en internet.

# Especificación de contenido para agentes

Proyecto: app **Game Theory** (`C:\Users\gamparo\Projects\GameTheory`). Produces el resumen de capítulos de un libro como JSON que la app renderiza.

## Lector
Guido: desarrollador senior dominicano que se prepara para líder técnico y quiere **dominar la teoría de juegos** a fondo. Lee en español. Quiere entender cada capítulo SIN leer el libro: completo, claro, con explicaciones extra donde el libro es denso. Nada de quizzes ni "escribe tu respuesta".

## Entrada
`work/<slug>/chNN.txt` — texto del capítulo extraído del PDF, con marcas `=== pN ===` por página. Puede faltar alguna tabla o figura, o traer encabezados/pies de página. Para Osborne también existe `work/<slug>/solNN.txt` con las soluciones oficiales de los ejercicios del capítulo. Bonanno trae las soluciones al final de cada capítulo.

## Salida (por capítulo)
1. `work/<slug>/chNN.json` — UN objeto `Chapter` (ver tipos en `src/content/schema.ts`):
```jsonc
{
  "number": 3,                       // número del capítulo (0 = introducción/prefacio si aplica)
  "title": "Título en español",
  "lede": "3–5 oraciones: de qué trata y por qué importa.",
  "centralIdea": "La idea central en una oración fuerte.",
  "centralNote": "Aclaración de una línea (opcional).",
  "simple": ["Párrafo 1 sin jerga con un ejemplo cotidiano dominicano (colmado, guagua, motoconcho, oficina, equipo de desarrollo)…", "Párrafo 2 opcional"],
  "rules": [{ "label": "Regla 3 de la estrategia", "text": "…", "note": "…" }],   // solo si el libro enuncia reglas/principios/leyes numeradas; si no, []
  "ideas": [                          // 8–14, cubriendo TODAS las secciones del capítulo, en orden
    {
      "title": "…",
      "story": "3–6 oraciones: qué dice el libro, la historia, los números clave.",
      "simple": "1–3 oraciones que desarman el concepto sin jerga.",
      "lesson": "La enseñanza.",
      "life": "Aplicación concreta a su trabajo/vida (liderar equipo, negociar sueldo, proveedores, proyectos, familia). Es TU ejemplo, no del autor.",
      "crossRef": "Opcional: conexión con otro capítulo u otro libro de la especialización.",
      "diagram": { … }                // opcional, solo si ayuda de verdad
    }
  ],
  "case": { "title": "…", "setup": "…", "steps": ["…"], "solution": "…", "life": "…" },  // si el capítulo tiene caso/ejemplo central; si no, omitir
  "leaderChecks": [{ "title": "…", "text": "…" }],   // 4–8: "Cómo aplicarlo como líder"
  "morals": [{ "title": "…", "text": "…" }],          // 6–10 lecciones en una frase
  "keyTerms": ["equilibrio-de-nash", "…"],            // 5–10 slugs de conceptos
  "exercises": []                                     // ver abajo
}
```
2. `work/<slug>/chNN.concepts.json` — lista de conceptos usados en `keyTerms`: `[{ "slug": "equilibrio-de-nash", "term": "Equilibrio de Nash", "english": "Nash equilibrium", "definition": "1–3 oraciones claras." }]`. Slug: español, minúsculas, sin acentos, con guiones. Antes de crear un concepto, revisa `tools/concepts-base.json` y REUSA ese slug si el concepto ya existe.

### Diagramas
- `{ "type":"matrix", "caption":"…", "rowLabel":"Jugador fila", "colLabel":"Jugador columna", "rows":["A","B"], "cols":["X","Y"], "cells":[[{"text":"3, 3","mark":"best"},{"text":"0, 5"}],[{"text":"5, 0"},{"text":"1, 1","mark":"trap"}]], "note":"…" }` — `mark` opcional: `best` (resultado cooperativo/óptimo) o `trap` (equilibrio malo / resultado donde terminan).
- `{ "type":"tree", "root":"…", "branches":[{ "who":"Si A…", "detail":"…", "outcome":"…", "result":"win|lose|risk" }] }`
- `{ "type":"bars", "bars":[{ "label":"…", "value":"40%", "pct":40, "color":"teal" }] }` — `pct` 0–100 a escala real; colores red|teal|gold|violet.
- `{ "type":"table", "headers":["…","…"], "rows":[["…","…"]] }`

### Ejercicios (solo libros de texto: Osborne y Bonanno)
`exercises`: 3–8 ejercicios representativos del capítulo, cada uno `{ "id": "<slug>-cNN-eK", "statement": "Enunciado en español, completo y autocontenido", "solution": ["Paso 1…", "Paso 2…", "Resultado…"], "source": "Ejercicio 16.1" }`. Usa las soluciones oficiales del libro cuando existan; si no hay solución oficial, resuélvelo tú con cuidado y explícalo paso a paso. Para los demás libros: `[]`.

## Reglas de contenido
- Español claro, cálido, directo. Oraciones cortas. Explica cada término técnico la primera vez.
- Fiel al libro: hechos, números, nombres y resultados como los da el libro. Si falta una tabla/figura en el texto, describe solo lo que dice la prosa; si reconstruyes algo a partir de datos del texto, dilo ("reconstruida a partir del texto"). Ejemplos inventados: márcalos "Ejemplo ilustrativo".
- No traduzcas pasajes textuales. Resume con tus palabras. Máximo UNA cita textual por capítulo, de menos de 15 palabras, entre comillas.
- Matemáticas (Osborne, Bonanno): explica la intuición primero y luego la formalización en texto plano legible (p. ej. "u₁(a₁, a₂)", "para todo a₁ en A₁"). Sin LaTeX.
- Libros no técnicos (Voss, Cialdini, Rumelt, Greene, Bueno de Mesquita): en cada idea conecta, cuando sea natural, con la teoría de juegos (en `crossRef` o en `simple`): qué juego es, qué jugador, qué información, qué compromiso. En *48 Laws of Power* agrega en cada ley su límite ético en `lesson` o `life`.
- Libros en español (Bueno de Mesquita): igual, en tu español.
- Extensión: capítulo completo, aprox. 2.500–4.500 palabras de texto.

## Validar
`npx tsx tools/check_chapter.ts work/<slug>/chNN.json` (ejecutar desde la raíz del proyecto). Debe imprimir `✓ válido`. Corrige hasta que pase. JSON válido: comillas dobles, sin comas finales, escapa comillas internas.

## Al terminar
Responde breve: archivos escritos, ideas y ejercicios por capítulo, qué no pudiste cubrir y por qué. No toques otros archivos. No publiques nada.

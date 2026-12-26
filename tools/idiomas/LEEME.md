# Añadir un idioma o más lecciones

El método es el mismo para todos los idiomas: escuchar, repetir, recordar, jugar y leer. Un curso es un archivo de texto.

1. Crea `tools/idiomas/<idioma>.txt` (copia el formato de `japones.txt`) o añade líneas al que ya existe. No hay límite de niveles ni de lecciones.
2. Ejecuta `npx tsx tools/idiomas/curso.ts <idioma>`. Valida y escribe `src/content/idiomas/<idioma>.json`.
3. La app lo descubre sola: aparece en «Idiomas».

| Línea | Contenido |
|---|---|
| `@` | id, nombre, nombre propio, voz (`ja-JP`), minutos por lección, moneda |
| `@intro` | una frase de presentación |
| `#` | nivel: título, objetivo, prueba |
| `=` | lección: id único, tipo (`escena`, `patron`, `historia`), lugar, título, lo que sabrás hacer |
| `L` | viñeta: quién habla (vacío si narra), texto, pronunciación, español |
| `W` | palabra: texto, pronunciación, español |
| `F` / `X` | patrón con `{}` y cada pieza que encaja en el hueco |
| `T` | una explicación corta |
| `Q` | pregunta, opción correcta y su pronunciación, dos incorrectas con la suya, por qué |
| `?` / `*` | juego del secreto: preguntas de sí o no, y cosas con los id de las preguntas que cumplen |
| `!` | mazo de letras; debajo, `letra sonido pista` |

No cambies el id de una lección publicada: con él se guarda el progreso. En idiomas sin letras nuevas, omite los mazos.
Los diálogos y ejemplos son propios: los libros guían el orden, no se copian.

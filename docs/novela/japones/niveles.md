# Un mundo, un nivel

Cada mundo cubre un nivel entero del JLPT: no se cierra hasta que la herramienta de cobertura diga que no falta nada. El tamaño lo manda el nivel, no al revés.

## Qué pide el examen
Fuente: guía oficial del JLPT de diciembre de 2026 (Japan Foundation, Sídney). Para aprobar hay que llegar a la nota total **y** al mínimo de cada sección.

| Nivel | Leer | Escuchar | Aprobado (de 180) | Mínimos |
|---|---|---|---|---|
| N5 | expresiones y frases típicas en hiragana, katakana y kanji básicos | conversaciones cortas y lentas del día a día | 80 | 38 de 120 en lengua y lectura, 19 de 60 en escucha |
| N4 | textos de temas cotidianos con vocabulario y kanji básicos | conversaciones diarias, despacio | 90 | 38 de 120 y 19 de 60 |
| N3 | textos concretos de la vida diaria, titulares, algo más difícil si hay apoyo | conversaciones seguidas casi a velocidad natural | 95 | 19 de 60 en lengua, lectura y escucha |
| N2 | artículos, comentarios, crítica sencilla; seguir el relato y la intención | conversaciones y noticias casi a velocidad natural | 90 | 19 de 60 en cada una |
| N1 | editoriales, crítica, textos abstractos o de lógica compleja | conversaciones, noticias y conferencias a velocidad natural | 100 | 19 de 60 en cada una |

El JLPT no mide hablar ni escribir: eso lo cubre Hablar con Rei.

Desde 2010 **no hay lista oficial** de palabras, kanji ni gramática. La referencia son las cifras del examen antiguo (acumuladas, aproximadas) y las listas de la comunidad; para N3, que no existía, solo hay estimaciones.

| Nivel | Palabras | Kanji |
|---|---|---|
| N5 | 800 | 100 |
| N4 | 1 500 | 300 |
| N3 | unas 3 700 (estimación) | unos 650 (estimación) |
| N2 | 6 000 | 1 000 |
| N1 | 10 000 | 2 000 |

Se cuentan palabras de diccionario: 食べます, 食べました y 食べて son una sola.

## Los cinco mundos
| Mundo | Partes | Estado |
|---|---|---|
| **N5** | El templo del silencio (1–10), El pueblo de las linternas (11–20), El camino de los viajeros (21–30) y La escuela de la última luz (31–35) | 1–20 publicadas |
| **N4** | La montaña de la calma (36–45) | empezada |
| **N3** | 46–65, en `biblia-n3-n1.md` | planeado |
| **N2** | 66–83 | planeado |
| **N1** | 84–111; cierra la serie | planeado |

No entran セックス ni 自殺. Las demás palabras delicadas de las listas (guerra, historia) salen de forma neutra, en noticias o archivos.

ただいま y おかえり siguen guardados para la última escena de la última novela del mundo N1, lleve el número que lleve.

## Medir la cobertura
`python tools/cobertura.py 5 --faltan --flojas` dice qué falta de N5 en toda la novela. `python tools/cobertura.py 5 --novela 31` comprueba el encargo de la 31.

## Cuándo está completo un mundo
1. **Palabras y kanji:** todos los de la lista del nivel salen en la historia, cada uno al menos 5 veces en 2 capítulos o más.
2. **Gramática:** cada punto del nivel está explicado por la historia y vuelve en otra novela.
3. **Lectura:** hay textos como los del nivel (avisos, correos, artículos, ensayo), no solo diálogos.
4. **Escucha:** hay capítulos que se pueden oír seguidos, a la velocidad del nivel.
5. **Prueba de cierre:** un capítulo final con ejercicios propios del mismo tipo que los del examen, con las notas de corte de arriba. No detiene la lectura.
6. **Revisión** del japonés por otra persona o agente.

Cumplirlo significa que el material cubre el nivel. Dominarlo depende de leer, repasar, escuchar y hablar.

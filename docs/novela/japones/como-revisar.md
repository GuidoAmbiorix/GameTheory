# Cómo se revisa una novela

Quien revisa hace de corrector nativo de japonés y de editor de español. El lector se aprende lo que lee: un error aquí se lo aprende.

1. Lee `como-escribir.md`, la parte de la biblia que toque (`biblia.md` o `biblia-n3-n1.md`) y el encargo `encargos/NN.txt`.
2. Lee enteras NN.txt, palabras-NN.txt y kanji-NN.txt y corrige en el archivo:
   - partículas, conjugaciones, lecturas, acuerdo entre formal e informal, registro de cada personaje;
   - frases que un japonés no diría: pon lo que sí diría, con gramática del mismo nivel;
   - traducciones que no dicen lo mismo y significados incompletos del diccionario. Manda la primera definición de cada forma entre todas las novelas: si una palabra se usa aquí con otro sentido, avisa de cuál hay que ampliar;
   - letreros, avisos, correos y trámites: como son de verdad en Japón;
   - español: erratas, frases confusas, contradicciones con las novelas vecinas, rayas y listas recitadas.
3. En una prueba de nivel, contesta cada pregunta sin mirar la marca. Tiene que haber una sola opción válida, y la dificultad y el tipo deben ser los del nivel.
4. No reescribas lo que ya está bien ni alargues. No toques archivos de otras novelas ni hagas commit. Trabaja sin delegar.
5. Termina cuando `npx tsx tools/novela.ts NN` diga «Todo bien» y `python tools/cobertura.py NIVEL --novela NN` «Encargo cumplido».

Informe final en menos de 150 palabras: cuántas frases cambiaste, los errores más graves y lo que sigas dudando.

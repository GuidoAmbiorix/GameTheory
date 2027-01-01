# Cómo se escribe una novela de la serie

Lee antes `biblia.md` (argumento y qué toca en cada novela), `03.txt`, `07.txt` y `10.txt` (el tono que le gustó al lector) y la novela anterior si ya existe.

## Qué es
Una **novela ligera**, no un libro de texto ni un juego. Lector: adulto hispano de Santo Domingo que empieza de cero y viaja a Japón. Le gustan la magia y la meditación. No debe aburrirse nunca ni sentir que le dan clase: la palabra japonesa es siempre lo que resuelve la escena. El mundo usa humor seco, detalles concretos, ternura y misterio.

- Español sencillo, frases cortas, párrafos de 1 a 4 líneas. Nada de explicar gramática con términos técnicos; si algo necesita aclararse, lo nota Nagi con una imagen, en una frase.
- Cada capítulo es una escena completa con un problema, un giro y un final que tira del siguiente. Nada de resúmenes ni moralejas dichas en voz alta.
- Cada capítulo tiene **un** hechizo (`!`): la frase más útil o más emotiva, dicha por Nagi, y su efecto mágico. Casi siempre una respiración (`~`) justo antes, distinta cada vez; puede faltar en alguno.
- Evita la prosa de molde: no abuses de «no era X, era Y», de tríos, de frases sentencia al final de cada párrafo ni de «como si» en cada línea. Varía cómo abren y cierran los capítulos.
- Diálogos y tramas propios. Nada copiado de Genki ni de otra obra.
- Nada sexual, político, religioso de verdad ni desagradable con personas reales (lo exige el permiso de las voces).

## Japonés
- Natural y correcto, como lo diría un nativo en esa situación, y a la altura de lo que toca. Nada traducido palabra por palabra del español. Ante la duda, elige la frase más común.
- Usa sobre todo gramática ya vista más la que toca en esta novela. Una o dos palabras nuevas por frase, no cinco.
- Registro: Nagi es un niño (ぼく; cortés con mayores, llano con amigos desde el mundo 3). Yuki, maestra serena. Mike, gato descarado. Kagami, entusiasta. Leo, adulto extranjero (わたし), correcto y simple.
- Una palabra nueva sale **3 veces o más** en la novela y vuelve en las siguientes. Recupera palabras de novelas anteriores: mira `palabras-*.txt`.
- El kanji entra con su palabra: desde que un kanji ha salido, esa palabra se escribe siempre con él. Los katakana, para extranjerismos y nombres.

## Formato (`NN.txt`, UTF-8)
```
@ m2 | El pueblo de las linternas
# 11 | El mercado de los espíritus | 11
## Título del capítulo
Narración en español. Una palabra suelta va {así} y la app añade su traducción.
> Mike | これ は いくら です か。 | ¿Cuánto cuesta esto?
= 夜 に なりました。 | Se hizo de noche.
+ 営業中 | Abierto
~ Pausa de respiración, una o dos frases.
! 水 を ください。 | Agua, por favor. | Lo que ocurre al decirlo.
***
```
- `>` diálogo, `=` narración en japonés, `+` letrero, menú, billete o carta corta, `~` respiración, `!` hechizo, `***` cambio de escena. Cada uno ocupa una sola línea. No hay líneas en blanco obligatorias.
- El tercer campo de `#` es el número de novela: su dibujo es `escena-NN.svg`.
- En la narración española no puede haber japonés fuera de `{}` ni los signos `{ } > | = +`.
- **Espacios:** todo el japonés va partido en palabras con un espacio, y cada trozo está en el diccionario. Partículas sueltas (は が を に で と も の へ か ね よ から まで). `です`, `でした`, `じゃない` sueltos. Los verbos y adjetivos conjugados son un trozo: `食べました`, `食べて`, `食べたい`, `大きくない`. Los auxiliares, aparte: `食べて います`, `食べて ください`, `行って も いい`. Contadores y cantidades, juntos: `三つ`, `二人`, `五百円`. Los signos van pegados a la palabra.
- **Tartamudeos y cortes:** usa `…` pegado a una palabra entera, nunca sílabas sueltas.

## Diccionario
`palabras-NN.txt`, una por línea, solo las formas que no estén ya en archivos anteriores:
```
食べます | たべます | comer
は | wa | señala de qué se habla
りんご | | manzana
```
Campos: forma exacta del texto | lectura en hiragana **si lleva kanji** (con okurigana incluida); si va en kana, vacío | español corto. Cada forma conjugada que uses tiene su línea: `食べました | たべました | comí, comió (comer)`. Nombres propios: `ポンタ | | Ponta (nombre)`; la app nunca los traduce. Si una forma tiene dos lecturas (人: ひと/にん), escribe la segunda junto a otra palabra (`三人`) o en kana.

`kanji-NN.txt`: cada kanji nuevo, `食 | comer`. Todos los kanji del texto deben estar aquí o en archivos anteriores.

**Una forma, una explicación.** En la app manda la primera línea que define una forma, así que mira antes si ya existe (`grep -h "^何 " docs/novela/japones/palabras-*.txt`) y úsala con ese sentido y esa lectura. `何` suelto se lee なに; para なん escribe なん en kana. Tras un nombre, さん va pegado: `ゴンタさん`.

**Cuántas veces sale cada palabra** lo dice la herramienta. Que no queden más de 10 palabras nuevas por debajo de 3 lecturas; fechas, edades y números no cuentan.

## Dibujo
`escena-NN.svg`: una sola escena de la novela en siluetas planas, al estilo de las de `src/modules/languages/components/NovelScene.vue` (míralas). `viewBox="0 0 400 300"`, sin atributos de tamaño, sin texto ni imágenes externas ni scripts ni `<style>`. Degradado de cielo, 2 o 3 capas de profundidad, una figura protagonista reconocible y una fuente de luz con halo (`radialGradient`). Todos los `id` empiezan por `eNN-`. Unas 15 a 40 formas, menos de 9 KB. Lo importante va entre y=20 y y=250 y entre x=60 y x=340: lo de fuera puede recortarse en el teléfono, y la parte de abajo se funde en negro. Movimiento con estas clases: `flicker` (luz), `sway` (se mece desde arriba), `breathe` (respira), `flame`, `drift` (flota), y grupos de círculos `fall-up`, `fall-down` o `fall-sparks` (nieve o chispas; da a cada círculo un `style="animation-duration:9s;animation-delay:-3s"` distinto y posiciones irregulares).

## Comprobar
`npx tsx tools/novela.ts NN` hasta que diga «Todo bien». Después relee el japonés entero buscando errores de partícula, de registro, de lectura y frases poco naturales, y el español buscando sosería. No toques otros archivos, no hagas commit, no rehagas el índice (no lances la herramienta sin número).

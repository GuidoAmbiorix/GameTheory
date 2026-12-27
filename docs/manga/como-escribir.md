# Cómo se escribe un arco

Lee antes: `biblia.md`, `mapa.md`, `capitulos.txt` (arco 1) y `arco-2.txt`. Son el modelo de tono, ritmo y formato.
Cada arco es un archivo: `arco-N.txt`, que empieza por `@ rei | japones | Rei, el que perdió las palabras | <nombre del arco>`. El formato de cada línea está al principio de `src/modules/languages/comic.ts`.

## La historia
- Se lee como un manhwa, nunca como una lección. Prohibido «hoy aprenderemos». El idioma se deduce por la escena.
- Rei narra en español (`N`): frío, irónico, preciso, frases cortas. Un plan por capítulo que se entienda, y un coste que él no quiere ver. Los pensamientos de An van con `(An)` delante, solo en sus capítulos.
- Cada capítulo: gancho en la primera viñeta, un giro, una decisión y un final que obligue a pasar al siguiente. Cada uno distinto del anterior en lugar, ritmo y tipo de conflicto. Nada de resumir lo ocurrido.
- Usa los datos de capítulos anteriores: lo que se siembra se recoge.
- Personajes, mundo y tramas propios. Nada tomado de obras existentes. Violencia sin recrearse; nada sexual.
- Español neutro y sencillo, de tú.

## El japonés
- Natural y correcto: lo que diría un japonés en esa escena, corto y con espacios entre palabras (partícula pegada a la palabra: `みずが ほしい`). Las terminaciones です, か, ね, よ, も van pegadas y se explican solas si están en `W`.
- Solo letras ya enseñadas. Palabra nueva: línea `W` y tres apariciones o más en los globos (`G`) u opciones (`D`) del capítulo.
- 7 a 9 palabras nuevas por capítulo, útiles para viajar o conversar. Repite palabras de arcos anteriores siempre que quepan.
- Los globos crecen con la serie. Arco 3: frases de 2 a 4 palabras. Arcos 4 y 5: frases completas y respuestas de dos frases. Arcos 6 y 7: conversación de verdad; en el 7, Rei ya piensa a ratos en japonés (globo `G | Rei` con su traducción).
- Desde el arco 4, escribe con kanji lo que ya se enseñó y con kana lo demás. Para que el validador lo entienda, pon en `W` la forma exacta que sale en el globo (`食べます`, `食べた`), con su pronunciación.
- `R` pide leer una palabra ya trazada, en el momento en que leerla cambia algo. De 3 a 6 por capítulo. Los dos sonidos falsos se parecen al bueno.
- `D`: dos opciones que sirvan en la escena y cuenten algo distinto de Rei (o de An). La trama principal sigue igual.

## Medida
De 20 a 28 viñetas por capítulo, de 12 a 18 dibujos nuevos y varios reutilizados (`1:rei-calcula`, `3:capataz`, con recortes `@x,y,zoom`; solo de capítulos anteriores de tu arco o de los arcos 1 y 2). Un `V | - |` para el silencio. Los nombres de dibujo, en minúsculas y con guiones. La escena de cada `V` tiene que bastar para dibujarla.

## Letras de cada arco
En `# n | título | letras`: separadas por espacios; tras `+`, las que salen por regla sin trazarse. `T` traza las primeras, en una o varias viñetas. Cada letra trazada debe salir en un `R` posterior, escrita igual.
- **Arco 3**: los 46 katakana y `ッ` `ー`, unos 4 a 6 por capítulo trazados; las marcas (ガ, パ…) y ティ ファ チェ, por regla. Todas deben quedar enseñadas al terminar el 32. ヲ, por regla.
- **Arco 4**: 人 名前 私 何 大きい 小さい 上 下 中 外 手 足 目 口 顔 声 今 今日 昨日 明日 男 女 大人 子供 高い 安い 新しい 古い 食べる 飲む 見る 買う 朝 昼 夜 年 本 猫 家 好き 面白い 美味しい 水
- **Arco 5**: 入口 出口 駅 東 西 南 北 右 左 開 閉 押す 引く 禁止 危険 非常口 空港 到着 出発 税関 地下鉄 電車 新幹線 指定席 自由席 営業中 薬局 病院 交番 町 道 店 円 行く 来る 歩く 走る 乗る 着く 帰る 旅行 天気 雨 雪 地震 神社 寺
- **Arco 6**: 話す 読む 聞く 書く 言う 思う 知る 教える 待つ 友達 母 父 寝る 起きる 働く 使う 作る 会社 仕事 予約 写真 大切 元気 大丈夫 お湯
- **Arco 7**: 忘れる 覚える 笑う 言葉 漢字 漫画 本当 学校 新聞. Muchos capítulos sin letras nuevas: se lee.
Cada arco puede usar las letras de los anteriores, pero de las **palabras** solo cuenta con las de los arcos 1 y 2: las demás se vuelven a poner en `W` la primera vez.

## Gramática de cada arco
3: números, hora, から / まで, へ いきます, にも, ～ましょう. 4: ～た, ～ない, ～でした, adjetivos y su negación, もう / まだ, より. 5: ～て ください, ～ても いい, ～ては だめ, ～ています, ～たい, に / で, direcciones. 6: です・ます con respeto, いらっしゃいます, ～たら, ～なら, ～かも しれない, ～と おもう, あげる / くれる / もらう. 7: habla natural, ～られる, ～ちゃった, ～んだ, relatos de varias frases.

## Lo que cada arco recibe y entrega
- **Fin del 2**: viajan Rei, An, Sora (el muchacho) y el viejo. Kuro sabe que Rei vive. Rei tiene su viejo cuaderno con ocho nombres y el noveno recortado; no puede leerlo entero. Sabe que el viejo es su noveno discípulo, y no se lo ha dicho a An. An guarda en secreto un frasco con el verdadero nombre del viejo, y sabe que fue acogido por «el Rei de antes». Los Gemelos quedaron libres de su técnica, como dos ancianos perdidos. An tiene una quemadura en el brazo por culpa del plan de Rei.
- **Fin del 3**: el katakana vuelve al mundo. Reira, derrotada, le dice a Rei que en el torneo del Juez se decide quién hereda su nombre. Sora se queda en la secta para arreglar relojes y trenes. Rei lee ya la mitad del cuaderno.
- **Fin del 4**: Rei traicionó a An en el 47; ella sabe quién fue él y sigue viva por poco. El Juez se quedó dentro de su propio pasado. El premio era un salvoconducto a la corte y pone precio a la cabeza de Rei. An se marcha con otros viajeros. El viejo se queda con Rei.
- **Fin del 5**: An decidió por Rei cuando estuvo enfermo y le salvó la vida; vuelven a viajar juntos, sin haberse perdonado. Kuro, ya sin miedo que repartir, los dejó pasar. La Cartógrafa perdió su mapa. Sora los lleva en su tren a la capital.
- **Fin del 6**: cayeron el Chambelán y la Actriz. Rei confundió a An con su imitación y eligió mal; le pidió perdón de verdad (recuperó la palabra que dejó en un frasco en el 11, si la dejó; escríbelo de forma que valga para las dos opciones). Aun así, An se va, con el frasco del viejo. El Heredero lleva el nombre de Rei y gobierna desde un trono vacío.
- **Final**: el Cero borra a quien lo usa sin dudar y deja a medias a quien duda. El viejo recupera su nombre (se lo devuelve An) y muere sosteniendo la puerta. Rei gasta sus letras para devolver al mundo las palabras robadas, y se queda sin ninguna. An le lee. El 120 repite, con los papeles cambiados, la primera escena del 1: alguien oye sonidos que no entiende, y esta vez Rei elige enseñar. La primera palabra es いし.

## Comprobar
`npx vitest run tests/comic.spec.ts` (tarda segundos). Mira solo las líneas de tus capítulos; los demás arcos se escriben a la vez. Para avanzar rápido, escribe tres o cuatro capítulos, comprueba, corrige y sigue. Terminas cuando no queda ningún aviso de tus capítulos.

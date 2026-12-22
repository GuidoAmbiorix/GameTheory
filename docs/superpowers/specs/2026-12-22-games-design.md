# Apartado de juegos: aprender teoría de juegos jugando

Fecha: 2026-12-22 · Estado: aprobado en conversación

## Objetivo

Un apartado «Juegos» donde cada juego entrena conceptos de teoría de juegos con:

1. **Lecciones**: partidas ya jugadas, comentadas jugada a jugada, con pausas «¿qué jugarías tú?».
2. **Jugar contra la máquina** con cuatro dificultades.
3. **Experiencia** para el personaje RPG.

Juegos: Nim, Hex, Póker (Kuhn y Hold'em heads-up con límite), Dominó dominicano por parejas y Ajedrez (Stockfish).

## Restricciones

- Mismo stack y estilo consola C; adaptable a 360/768/1440 px; funciona sin internet una vez cargado.
- Comentarios explican conceptos, sin anécdotas. Los conceptos enlazan al glosario cuando existe el slug.
- Stockfish se carga como programa aparte (Web Worker, protocolo UCI) con su licencia GPL-3 y enlace a su código; la app no se enlaza con él.
- Las partidas de las lecciones se validan al construir: una jugada ilegal falla la validación.
- Los resultados se guardan en Dexie y viajan con la partida sincronizada.

## Arquitectura (módulo `src/modules/games`)

- **Rutas**: `/juegos` (sala), `/juegos/:juego` (lecciones y jugar), `/juegos/:juego/leccion/:id`, `/juegos/:juego/jugar`.
- **Base común**
  - `Lesson`: `{ id, game, title, concept, summary, steps: LessonStep[] }`. Cada paso: jugada en notación del juego, comentario, conceptos (slugs), y opcionalmente `ask: true` (pausa) con jugadas aceptadas.
  - `LessonPlayer.vue`: avanza/retrocede, muestra comentario, en pausas deja jugar y compara.
  - Tabla Dexie `gameRecords`: `{ id, game, kind: 'lesson' | 'guess' | 'match', ref, result, difficulty, at }`. Se agrega a la sincronización (`SYNC_TABLES`).
  - XP: +100 lección completada, +40 por jugada acertada (una vez por pausa), +30 × dificultad (1–4) por victoria. Se suma en `computeCharacter` como estadística «Juegos».
- **Cada juego** aporta: reglas puras (TS, con tests), IA, tablero Vue y lecciones JSON.

## Juegos

### Nim
- Montones configurables; quien toma el último gana (normal).
- IA: suma nim exacta; con probabilidad según dificultad juega al azar (fácil 60 %, medio 35 %, difícil 10 %, experto 0 %).
- Lecciones: posiciones P y N, la suma nim, por qué es inducción hacia atrás.

### Hex
- Tableros 7, 9 y 11. Rojo une arriba-abajo, azul izquierda-derecha. Sin regla de intercambio en el modo contra la máquina (opcional más adelante).
- IA: MCTS con simulaciones aleatorias en Web Worker; dificultad = iteraciones.
- Lecciones: puente, bloqueo a distancia, argumento de robo de estrategia de Nash.

### Póker
- **Kuhn** (J, Q, K; apuesta 1): bot con la estrategia de equilibrio (familia α; farol con J en proporción α, apuesta con K en 3α).
- **Hold'em heads-up con límite**: ciegas 1/2, apuestas fijas; bot por equidad Monte Carlo con faroles mezclados.
- Lecciones: equilibrio de Kuhn, pot odds y valor esperado, farol y semi-farol.

### Dominó dominicano por parejas
- 4 jugadores, doble seis, 7 fichas, sin pozo. Sale el doble seis en la primera mano; luego sale quien ganó.
- Puntos: el ganador suma los puntos de las fichas de todos los demás; capicúa +25; tranque: gana la pareja con menos puntos y suma todos. Partida a 200.
- Bots: registran qué números no tiene cada jugador (por sus pases), cuentan fichas vistas, evitan tapar el número del compañero, juegan dobles pronto, y cierran cuando conviene.
- Panel opcional «lo que se sabe»: números que cada jugador no tiene.
- Lecciones: manos comentadas (inferencia por pase, señal de salida, cuándo trancar).

### Ajedrez
- Reglas y notación: chess.js. Motor: Stockfish (WASM, lite single-thread) en worker; dificultad = Skill Level (fácil 2, medio 8, difícil 14, experto 20).
- Análisis: tras cada jugada, botón «¿Qué piensa la máquina?» con 3 líneas (MultiPV) y evaluación.
- Lecciones: Morphy vs Duque y Conde (1858), la Inmortal (Anderssen–Kieseritzky 1851), Deep Blue vs Kaspárov 1997 partida 6.

## Entregas

1. Base común + Nim + Hex.
2. Póker.
3. Dominó.
4. Ajedrez.

## Pruebas

- Reglas: Nim, Hex (detección de ganador), Kuhn y Hold'em (ranking de manos), Dominó (jugadas legales, puntuación, tranque, capicúa), Ajedrez (vía chess.js).
- IA: Nim gana siempre desde posición N en experto; Kuhn respeta las frecuencias del equilibrio.
- Lecciones: cada paso es legal en su juego.
- `vitest`, `vue-tsc`, `vite build`, validación de contenido.

## Fuera de alcance

- Juego en línea contra otras personas.
- Backgammon, dados del mentiroso, dilema del prisionero repetido (posibles ampliaciones).

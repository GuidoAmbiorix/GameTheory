# Gimnasio mental: pensar rápido, pensar lento y medir la niebla

Fecha: 2026-12-22 · Amplía `2026-12-22-games-design.md`

## Qué dice la evidencia (y qué decide)

- Entrenar un juego mejora ese juego y habilidades muy parecidas; la transferencia a la inteligencia general es pequeña o nula (Sala y Gobet, 2017; Sala et al., 2019). → La app no promete subir el CI ni incluye dual n-back.
- Una sola sesión de juego con retroalimentación redujo sesgos al menos 2 meses (Morewedge et al., 2015) y mejoró un caso de decisión real (Sellier et al., 2019: 29 % menos de elecciones sesgadas). → «Regla oculta».
- Menos de una hora de entrenamiento probabilístico mejoró pronósticos 6–11 % (Chang et al., 2016). → «Calibración».
- ACTIVE: velocidad de procesamiento con refuerzos, 40 % frente a 49 % de demencia a 20 años, en mayores de 65; sin refuerzos no hubo beneficio. → «Campo visual», presentado con esa limitación de edad.
- El ejercicio mejora cognición general (SMD 0,42; Singh et al., 2025). La niebla mental es un síntoma con muchas causas (sueño, tiroides, B12, ánimo, fármacos). → «Chequeo», que mide y relaciona con sueño y ejercicio, sin prometer cura.
- La prueba de vigilancia de 3 minutos detecta falta de sueño (Basner et al., 2011), aunque su equivalencia con la de 10 minutos se discute. → Comparar solo contigo mismo y con la misma duración.

## Ejercicios

| Id | Ritmo | Mecánica | Teoría de juegos |
|---|---|---|---|
| relampago | rápido | matrices 2×2 con tiempo adaptativo | mejor respuesta, dominancia, Nash |
| visual | rápido | figura central + blanco periférico, exposición adaptativa | ninguna (complemento) |
| regla | lento | descubrir la regla que cumple 2-4-6 | información, falsación |
| calibracion | lento | 10 afirmaciones con confianza; puntaje Brier | creencias |
| dilema | lento | dilema repetido contra una estrategia oculta | cooperación, reputación, Bayes |
| niebla | medir | sueño, ejercicio, niebla y tiempo de reacción | ninguna |

Registros en `gameRecords` (`score` y `data` opcionales, sincronizados). El chequeo no da XP: medir no debe premiarse por resultado.
Página `/juegos/ciencia` con la evidencia, su fuerza y enlaces.

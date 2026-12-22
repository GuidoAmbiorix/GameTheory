// Escaleras de dificultad del gimnasio. Cada función traduce un nivel (desde 1) a los parámetros del ejercicio.
const at = <T,>(xs: T[], level: number) => xs[Math.min(xs.length, Math.max(1, level)) - 1]

/** 4 tipos de pregunta × 3 velocidades. */
export function lightningLevel(k: number) {
  const tier = Math.min(4, Math.ceil(k / 3))
  return { tier, limit: Math.round([8000, 5500, 3500][(k - 1) % 3] * [1, 1.3, 1.6, 2][tier - 1]) }
}
export const visualLevel = (k: number) => ({ goal: at([320, 270, 230, 195, 165, 140, 118, 100, 84, 67], k), noise: at([0, 3, 6, 8, 10, 12, 15, 18, 21, 23], k) })
export const ruleLevel = (k: number) => ({ tests: at([12, 11, 10, 9, 8, 7, 6, 5, 5, 4], k), pool: at([6, 7, 8, 9, 10, 11, 12, 12, 13, 13], k) })
export const calibrationGoal = (k: number) => at([0.25, 0.23, 0.21, 0.19, 0.17, 0.15, 0.13, 0.11], k)
export const dilemmaLevel = (k: number) => ({ pool: at([2, 3, 3, 4, 5, 6, 7, 8, 8, 8], k), noise: at([0, 0, 0, 0, 0, 0, 0, 0, 0.05, 0.1], k), goal: at([60, 65, 75, 75, 75, 80, 80, 80, 80, 85], k) })

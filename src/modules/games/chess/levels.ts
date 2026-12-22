export const CHESS_LEVELS = 10
/** Por nivel: habilidad de Stockfish (0–20), jugadas de profundidad y frecuencia de jugadas al azar. */
export const chessLevel = (k: number) => ({
  skill: [0, 0, 0, 0, 2, 4, 7, 11, 16, 20][k - 1],
  depth: [1, 1, 2, 3, 4, 6, 8, 10, 12, 15][k - 1],
  slip: [0.55, 0.35, 0.2, 0.08, 0, 0, 0, 0, 0, 0][k - 1],
})

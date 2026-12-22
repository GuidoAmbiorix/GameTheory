import { bestMove } from './mcts'

self.onmessage = (e: MessageEvent<{ cells: number[]; n: number; turn: 1 | 2; iterations: number }>) => {
  const { cells, n, turn, iterations } = e.data
  self.postMessage(bestMove(cells, n, turn, iterations))
}

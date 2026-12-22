// Stockfish corre como programa aparte en un Web Worker y se le habla por el protocolo UCI.
// Licencia GPL-3: public/stockfish/COPYING.txt. Código: https://github.com/nmrugg/stockfish.js
export interface Line { /** Ventaja en centipeones para quien mueve; ±(100000 − n) = mate en n jugadas. */ score: number; moves: string[] }

/** Lee una línea «info … multipv … score … pv …»; null si no trae una variante completa. */
export function parseInfo(text: string): { pv: number; line: Line } | null {
  const m = /multipv (\d+) .*?score (cp|mate) (-?\d+)( lowerbound| upperbound)?.*? pv (.+)$/.exec(text)
  if (!m || m[4]) return null
  const n = Number(m[3])
  return { pv: Number(m[1]), line: { score: m[2] === 'cp' ? n : n > 0 ? 100000 - n : -100000 - n, moves: m[5].trim().split(' ') } }
}
/** Ventaja legible, vista desde las blancas. */
export function showScore(score: number, turn: 'w' | 'b') {
  const s = turn === 'w' ? score : -score
  if (Math.abs(s) > 90000) return `${s > 0 ? '' : '−'}M${100000 - Math.abs(s)}`
  return `${s > 0 ? '+' : s < 0 ? '−' : ''}${(Math.abs(s) / 100).toFixed(1).replace('.', ',')}`
}

export class Engine {
  private w: Worker
  private queue: Promise<unknown>
  private onLine: (l: string) => void = () => {}
  private fail: (e: Error) => void = () => {}
  private dead: Error | null = null

  constructor() {
    this.w = new Worker(`${import.meta.env.BASE_URL}stockfish/stockfish-19-lite-single.js`)
    this.w.onmessage = (e) => { if (typeof e.data === 'string') for (const l of e.data.split('\n')) this.onLine(l) }
    this.w.onerror = () => this.stop(new Error('No se pudo cargar Stockfish. Revisa la conexión y vuelve a intentarlo.'))
    this.queue = this.ask(['uci'], (l) => l === 'uciok')
    this.queue.catch(() => {})
  }
  private stop(e: Error) { this.dead = e; this.fail(e) }
  private ask(send: string[], end: (l: string) => boolean, each: (l: string) => void = () => {}) {
    return new Promise<string>((ok, no) => {
      if (this.dead) return no(this.dead)
      this.fail = no
      this.onLine = (l) => { each(l); if (end(l)) ok(l) }
      for (const s of send) this.w.postMessage(s)
    })
  }
  /** Las peticiones van en fila: el motor atiende una a la vez. */
  private next<T>(job: () => Promise<T>): Promise<T> {
    const p = this.queue.then(job)
    this.queue = p.catch(() => {})
    return p
  }
  search(fen: string, opt: { depth: number; skill?: number; lines?: number }): Promise<{ best: string; lines: Line[] }> {
    return this.next(async () => {
      const lines: Line[] = []
      const last = await this.ask(
        [`setoption name Skill Level value ${opt.skill ?? 20}`, `setoption name MultiPV value ${opt.lines ?? 1}`, `position fen ${fen}`, `go depth ${opt.depth}`],
        (l) => l.startsWith('bestmove'),
        (l) => { const i = parseInfo(l); if (i) lines[i.pv - 1] = i.line },
      )
      return { best: last.split(' ')[1], lines: lines.filter(Boolean) }
    })
  }
  close() { this.stop(new Error('Motor cerrado')); this.w.terminate() }
}

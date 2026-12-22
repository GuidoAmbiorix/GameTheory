// Cuentas de ajedrez que no necesitan motor: intercambios, piezas colgadas, movilidad y rey y peón contra rey.
import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js'
import { spanish } from '../adapter'

export const VALUE: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 }
export const NAME: Record<PieceSymbol, string> = { p: 'peón', n: 'caballo', b: 'alfil', r: 'torre', q: 'dama', k: 'rey' }
export const THE: Record<PieceSymbol, string> = { p: 'el peón', n: 'el caballo', b: 'el alfil', r: 'la torre', q: 'la dama', k: 'el rey' }
export const flip = (c: Color): Color => (c === 'w' ? 'b' : 'w')

/** Material que gana quien mueve si solo se captura en esa casilla, siempre con la pieza más barata y parando cuando conviene. */
export function gain(c: Chess, sq: Square): number {
  const target = c.get(sq)
  if (!target || target.color === c.turn() || !c.attackers(sq, c.turn()).length) return 0
  const m = c.moves({ verbose: true }).filter((x) => x.to === sq && x.captured).sort((a, b) => VALUE[a.piece] - VALUE[b.piece])[0]
  if (!m) return 0
  c.move(m)
  const v = Math.max(0, VALUE[target.type] - gain(c, sq))
  c.undo()
  return v
}
export interface Loose { sq: Square; type: PieceSymbol; gain: number }
/** Piezas de `color` que el otro bando ganaría si le tocara mover. */
export function loose(fen: string, color: Color): Loose[] {
  const c = new Chess(fen)
  if (c.turn() === color && (c.inCheck() || !c.setTurn(flip(color)))) return []
  return c.board().flat().flatMap((p) => { if (!p || p.color !== color || p.type === 'k') return []; const g = gain(c, p.square); return g > 0 ? [{ sq: p.square, type: p.type, gain: g }] : [] }).sort((a, b) => b.gain - a.gain)
}
export function material(fen: string) {
  let w = 0
  let b = 0
  for (const ch of fen.split(' ')[0]) { const v = VALUE[ch.toLowerCase() as PieceSymbol]; if (!v || v === 100) continue; if (ch === ch.toUpperCase()) w += v; else b += v }
  return { w, b }
}
/** Jugadas de cada pieza (sin peones ni rey) del bando que mueve. */
export function mobility(fen: string) {
  const c = new Chess(fen)
  return c.board().flat().flatMap((p) => (p && p.color === c.turn() && !'pk'.includes(p.type) ? [{ sq: p.square, type: p.type, n: c.moves({ square: p.square }).length }] : [])).sort((a, b) => a.n - b.n)
}
export const mates = (c: Chess) => c.moves({ verbose: true }).filter((m) => m.san.endsWith('#'))
/** Variante en notación española a partir de coordenadas. */
export function words(fen: string, line: string[]) {
  const c = new Chess(fen)
  return line.map((m) => spanish(c.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] }).san)).join(' ')
}

// ---- Rey y peón blancos contra rey negro: solución completa por retroceso. Casillas 0 = a1 … 63 = h8.
const near = Array.from({ length: 64 }, (_, a) => Array.from({ length: 64 }, (_, b) => b).filter((b) => a !== b && Math.abs((a & 7) - (b & 7)) <= 1 && Math.abs((a >> 3) - (b >> 3)) <= 1))
const touch = near.map((xs) => { const t = new Uint8Array(64); for (const x of xs) t[x] = 1; return t })
const hits = (p: number, k: number) => (k === p + 7 && (p & 7) > 0) || (k === p + 9 && (p & 7) < 7)
const at = (wk: number, bk: number, p: number) => (p * 64 + wk) * 64 + bk
let solved: [Uint8Array, Uint8Array] | null = null
function solve() {
  const W = new Uint8Array(64 ** 3) // mueven blancas y ganan
  const B = new Uint8Array(64 ** 3) // mueven negras y pierden
  const legal = (wk: number, bk: number, p: number) => wk !== bk && wk !== p && bk !== p && !touch[wk][bk]
  for (let more = true; more; ) {
    more = false
    for (let p = 55; p >= 8; p--) for (let wk = 0; wk < 64; wk++) for (let bk = 0; bk < 64; bk++) {
      if (!legal(wk, bk, p)) continue
      const i = at(wk, bk, p)
      if (!W[i] && !hits(p, bk)) {
        const up = p + 8
        let win = false
        if (up !== wk && up !== bk) {
          if (up >= 56) win = !touch[bk][up] || !!touch[wk][up]
          else win = !!B[at(wk, bk, up)] || (p < 16 && up + 8 !== wk && up + 8 !== bk && !!B[at(wk, bk, up + 8)])
        }
        if (!win) for (const k of near[wk]) if (k !== p && k !== bk && !touch[k][bk] && B[at(k, bk, p)]) { win = true; break }
        if (win) { W[i] = 1; more = true }
      }
      if (!B[i]) {
        let moves = 0
        let safe = false
        for (const k of near[bk]) {
          if (touch[k][wk] || k === wk || hits(p, k)) continue
          moves++
          if (k === p || !W[at(wk, k, p)]) { safe = true; break }
        }
        if (!safe && (moves || hits(p, bk))) { B[i] = 1; more = true }
      }
    }
  }
  return [W, B] as [Uint8Array, Uint8Array]
}
export const sqName = (i: number) => 'abcdefgh'[i & 7] + ((i >> 3) + 1)
export const sqIndex = (s: string) => s.charCodeAt(0) - 97 + (Number(s[1]) - 1) * 8
/** ¿Ganan las blancas con juego perfecto? */
export function kpkWins(wk: number, bk: number, p: number, turn: Color) {
  solved ??= solve()
  return !!solved[turn === 'w' ? 0 : 1][at(wk, bk, p)]
}
export const kpkLegal = (wk: number, bk: number, p: number, turn: Color) => wk !== bk && wk !== p && bk !== p && !touch[wk][bk] && !(turn === 'w' && hits(p, bk))
export function kpkFen(wk: number, bk: number, p: number, turn: Color) {
  const g = Array(64).fill('')
  g[wk] = 'K'; g[bk] = 'k'; g[p] = 'P'
  const rows = Array.from({ length: 8 }, (_, r) => { let s = ''; let e = 0; for (let f = 0; f < 8; f++) { const x = g[(7 - r) * 8 + f]; if (x) { s += (e || '') + x; e = 0 } else e++ } return s + (e || '') })
  return `${rows.join('/')} ${turn} - - 0 1`
}

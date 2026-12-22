import type { Tile } from './rules'

export interface Placed { tile: Tile; /** Centros de las dos mitades, en unidades de media ficha. */ a: [number, number]; b: [number, number] }
/** Ancho útil de cada brazo antes de doblar. */
const W = 5

/** Un brazo de la cadena: sale del centro hacia la derecha y baja en serpentina. */
function arm(tiles: Tile[], start: number): Placed[] {
  let x = start
  let y = 0
  let d = 1
  const out: Placed[] = []
  for (let k = 0; k < tiles.length; k++) {
    const t = tiles[k]
    const dbl = t[0] === t[1]
    const len = dbl ? 1 : 2
    if (d * x + len <= W) {
      out.push(dbl ? { tile: t, a: [x + d / 2, y - 0.5], b: [x + d / 2, y + 0.5] } : { tile: t, a: [x + d / 2, y], b: [x + d * 1.5, y] })
      x += d * len
      continue
    }
    // Esquina: dos fichas hacia abajo y se vuelve en sentido contrario.
    out.push({ tile: t, a: [x + d / 2, y], b: [x + d / 2, y + 1] })
    const u = tiles[++k]
    if (!u) break
    if (u[0] === u[1]) {
      out.push({ tile: u, a: [x + d / 2 - 0.5, y + 2], b: [x + d / 2 + 0.5, y + 2] })
      y += 2
      x -= d / 2
    } else {
      out.push({ tile: u, a: [x + d / 2, y + 2], b: [x + d / 2, y + 3] })
      y += 3
    }
    d = -d
  }
  return out
}

/** Dibujo de la mesa: la salida queda en el centro; el brazo izquierdo es el derecho girado media vuelta. */
export function table(line: Tile[], anchor: number) {
  if (!line.length) return { pieces: [] as Placed[], x: -W - 1, y: -1.5, w: 2 * W + 2, h: 3 }
  const c = line[anchor]
  const dbl = c[0] === c[1]
  const half = dbl ? 0.5 : 1
  const right = arm(line.slice(anchor + 1), half)
  const left = arm(line.slice(0, anchor).reverse().map(([p, q]): Tile => [q, p]), half).map((p): Placed => ({ tile: p.tile, a: [-p.a[0], -p.a[1]], b: [-p.b[0], -p.b[1]] }))
  const pieces: Placed[] = [...left.reverse(), { tile: c, a: dbl ? [0, -0.5] : [-0.5, 0], b: dbl ? [0, 0.5] : [0.5, 0] }, ...right]
  const xs = pieces.flatMap((p) => [p.a[0], p.b[0]])
  const ys = pieces.flatMap((p) => [p.a[1], p.b[1]])
  const x = Math.min(-W - 1, Math.min(...xs) - 0.6)
  const y = Math.min(-1.5, Math.min(...ys) - 0.8)
  return { pieces, x, y, w: Math.max(W + 1, Math.max(...xs) + 0.6) - x, h: Math.max(1.5, Math.max(...ys) + 0.8) - y }
}

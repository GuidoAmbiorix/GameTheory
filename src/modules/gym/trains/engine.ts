// Motor de «Guardagujas»: red de vías sobre una rejilla, geometría y simulación. Sin Vue ni canvas, para poder probarlo.

export type Cell = [number, number]
export interface TNode {
  id: number
  kind: 'root' | 'switch' | 'station'
  cell: Cell
  parent: number
  children: number[]
  /** Casillas desde el nodo anterior hasta este, ambas incluidas. */
  path: Cell[]
  station?: number
  /** Número visible del cambio de vía. */
  label?: number
}
export interface Tree {
  cols: number
  rows: number
  nodes: TNode[]
  stations: number[]
  switches: number[]
}

const DIRS: Cell[] = [[1, 0], [0, 1], [-1, 0], [0, -1]]
const key = (c: Cell) => c[1] * 100 + c[0]
/** Tamaño de rejilla para n estaciones (horizontal). */
export const gridFor = (n: number): Cell => (n <= 4 ? [7, 4] : n <= 6 ? [8, 5] : n <= 9 ? [9, 6] : n <= 12 ? [10, 7] : [12, 7])

/** Hace crecer una red al azar; null si se queda sin sitio. Cada casilla la usa una sola vía: no hay cruces. */
function grow(n: number, cols: number, rows: number, rnd: () => number): Tree | null {
  const used = new Set<number>()
  const free = (c: Cell) => c[0] >= 0 && c[1] >= 0 && c[0] < cols && c[1] < rows && !used.has(key(c))
  const add = (c: Cell, d: number): Cell => [c[0] + DIRS[d][0], c[1] + DIRS[d][1]]
  const nodes: TNode[] = []
  const wide = cols >= rows
  const from: Cell = wide ? [0, 1 + Math.floor(rnd() * (rows - 2))] : [1 + Math.floor(rnd() * (cols - 2)), 0]
  nodes.push({ id: 0, kind: 'root', cell: from, parent: -1, children: [], path: [from] })
  used.add(key(from))
  interface Tip { node: number; d: number; path: Cell[]; dead?: boolean }
  const step = (t: Tip, d: number) => {
    const c = add(t.path[t.path.length - 1], d)
    used.add(key(c))
    t.path.push(c)
    t.d = d
  }
  const walk = (t: Tip, max: number) => {
    for (let k = 0; k < max; k++) {
      const at = t.path[t.path.length - 1]
      const opts = [t.d, t.d, t.d, (t.d + 1) % 4, (t.d + 3) % 4].filter((d) => free(add(at, d)))
      if (!opts.length) return
      step(t, opts[Math.floor(rnd() * opts.length)])
    }
  }
  const first: Tip = { node: 0, d: wide ? 0 : 1, path: [from] }
  step(first, first.d)
  step(first, first.d)
  let tips: Tip[] = [first]
  while (tips.length < n) {
    const live = tips.filter((t) => !t.dead)
    if (!live.length) return null
    const t = live[Math.floor(rnd() * live.length)]
    const at = t.path[t.path.length - 1]
    const opts = [t.d, (t.d + 1) % 4, (t.d + 3) % 4].filter((d) => free(add(at, d)))
    if (opts.length < 2) { t.dead = true; continue }
    if (opts.length === 3) opts.splice(Math.floor(rnd() * 3), 1)
    const id = nodes.length
    nodes.push({ id, kind: 'switch', cell: at, parent: t.node, children: [], path: t.path })
    const kids = opts.map((d): Tip => { const k: Tip = { node: id, d, path: [at] }; step(k, d); return k })
    // Alargar después de abrir las dos ramas: así ninguna tapa a la otra.
    for (const k of kids) walk(k, Math.floor(rnd() * 3))
    tips = tips.filter((x) => x !== t).concat(kids)
  }
  // Las puntas buscan el espacio vacío para llenar el tablero.
  for (const t of tips) walk(t, Math.floor(rnd() * 3))
  for (const t of tips) nodes.push({ id: nodes.length, kind: 'station', cell: t.path[t.path.length - 1], parent: t.node, children: [], path: t.path })
  for (const x of nodes) if (x.parent >= 0) nodes[x.parent].children.push(x.id)
  const order = (a: TNode, b: TNode) => a.cell[1] - b.cell[1] || a.cell[0] - b.cell[0]
  const stations = nodes.filter((x) => x.kind === 'station').sort(order)
  const switches = nodes.filter((x) => x.kind === 'switch').sort(order)
  stations.forEach((x, k) => (x.station = k))
  switches.forEach((x, k) => (x.label = k + 1))
  return { cols, rows, nodes, stations: stations.map((x) => x.id), switches: switches.map((x) => x.id) }
}

/** Nota de una red: reparte bien las estaciones, llena el tablero y no obliga a decidir demasiado seguido. */
function rate(t: Tree, labels: boolean) {
  const st = t.stations.map((s) => t.nodes[s].cell)
  let near = 0
  for (const a of st) near += Math.min(...st.filter((b) => b !== a).map((b) => Math.hypot(a[0] - b[0], a[1] - b[1])))
  let score = (near / st.length) * 3
  score += (new Set(t.nodes.flatMap((x) => x.path.map(key))).size / (t.cols * t.rows)) * 6
  const short = t.nodes.filter((x) => x.kind === 'switch' && x.path.length < 3).length
  score -= (short / t.switches.length) * 2
  if (labels) {
    // El rótulo ocupa la parte baja de la casilla y se extiende a los lados.
    const busy = new Set(t.nodes.filter((x) => x.kind !== 'root').map((x) => key(x.cell)))
    for (const [c, r] of st) {
      for (const d of [-1, 1]) if (busy.has(key([c + d, r]))) score -= 4
      if (busy.has(key([c, r + 1]))) score -= 1.5
      if (r === t.rows - 1) score -= 0.3
    }
  }
  return score
}

export function makeTree(n: number, opt: { vertical?: boolean; labels?: boolean; rnd?: () => number } = {}): Tree {
  const rnd = opt.rnd ?? Math.random
  let [cols, rows] = opt.labels ? (n <= 4 ? [7, 5] : [8, 6]) : gridFor(n)
  if (opt.vertical) [cols, rows] = [opt.labels ? 5 : Math.min(7, rows), opt.labels ? 8 : Math.max(cols, 5)]
  let best: Tree | null = null
  let top = -Infinity
  for (let good = 0, tries = 0; good < 40 && tries < 4000; tries++) {
    const t = grow(n, cols, rows, rnd)
    if (!t) continue
    good++
    const s = rate(t, !!opt.labels)
    if (s > top) { top = s; best = t }
  }
  if (!best) throw new Error(`No cupo una red de ${n} estaciones en ${cols}×${rows}`)
  return best
}

export interface Edge {
  xs: Float32Array
  ys: Float32Array
  /** Longitud acumulada hasta cada punto. */
  at: Float32Array
  len: number
}
export interface Geometry {
  w: number
  h: number
  /** Lado de una casilla en píxeles. */
  size: number
  pos: { x: number; y: number }[]
  /** Vía que llega a cada nodo (la del nodo 0 está vacía). */
  edges: (Edge | null)[]
}

export function layout(tree: Tree, w: number): Geometry {
  const size = w / tree.cols
  const h = size * tree.rows
  const mid = (c: Cell) => ({ x: (c[0] + 0.5) * size, y: (c[1] + 0.5) * size })
  const half = (a: { x: number; y: number }, b: { x: number; y: number }) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
  const edges = tree.nodes.map((n): Edge | null => {
    if (n.parent < 0) return null
    const p = tree.nodes[n.parent]
    // Un tramo empieza al entrar en la casilla del cambio y acaba al entrar en la del siguiente:
    // la aguja se decide en el borde del disco y la curva se recorre entera.
    const cells = n.path.map(mid)
    const pts = [p.kind === 'root' ? cells[0] : half(mid(p.path[p.path.length - 2]), cells[0]), ...cells]
    if (n.kind === 'switch') pts[pts.length - 1] = half(cells[cells.length - 2], cells[cells.length - 1])
    const xs: number[] = [pts[0].x]
    const ys: number[] = [pts[0].y]
    for (let k = 1; k < pts.length - 1; k++) {
      const [a, v, b] = [pts[k - 1], pts[k], pts[k + 1]]
      const cut = (q: { x: number; y: number }) => { const l = Math.hypot(q.x - v.x, q.y - v.y) || 1; const f = Math.min(size / 2, l) / l; return { x: v.x + (q.x - v.x) * f, y: v.y + (q.y - v.y) * f } }
      const s = cut(a)
      const e = cut(b)
      if (Math.abs((s.x - v.x) * (e.y - v.y) - (s.y - v.y) * (e.x - v.x)) < 0.01) { xs.push(v.x); ys.push(v.y); continue }
      for (let i = 0; i <= 10; i++) {
        const t = i / 10
        xs.push((1 - t) ** 2 * s.x + 2 * t * (1 - t) * v.x + t * t * e.x)
        ys.push((1 - t) ** 2 * s.y + 2 * t * (1 - t) * v.y + t * t * e.y)
      }
    }
    xs.push(pts[pts.length - 1].x)
    ys.push(pts[pts.length - 1].y)
    // Puntos repetidos dejarían un tramo sin dirección.
    for (let k = xs.length - 1; k > 0; k--) if (Math.hypot(xs[k] - xs[k - 1], ys[k] - ys[k - 1]) < 0.01) { xs.splice(k, 1); ys.splice(k, 1) }
    const at = new Float32Array(xs.length)
    for (let k = 1; k < xs.length; k++) at[k] = at[k - 1] + Math.hypot(xs[k] - xs[k - 1], ys[k] - ys[k - 1])
    return { xs: Float32Array.from(xs), ys: Float32Array.from(ys), at, len: at[at.length - 1] }
  })
  return { w, h, size, pos: tree.nodes.map((n) => mid(n.cell)), edges }
}

/** Punto y ángulo a la distancia d de una vía. */
export function along(e: Edge, d: number, out: { x: number; y: number; a: number }) {
  const { xs, ys, at } = e
  let lo = 0
  let hi = at.length - 1
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1
    if (at[m] <= d) lo = m
    else hi = m
  }
  const t = (d - at[lo]) / (at[hi] - at[lo] || 1)
  out.x = xs[lo] + (xs[hi] - xs[lo]) * t
  out.y = ys[lo] + (ys[hi] - ys[lo]) * t
  out.a = Math.atan2(ys[hi] - ys[lo], xs[hi] - xs[lo])
  return out
}

export interface Train {
  id: number
  target: number
  value: number
  /** Nodos a los que llega cada tramo ya elegido. */
  route: number[]
  /** Distancia recorrida en el último tramo; negativa mientras sigue en el túnel. */
  d: number
}
export interface Arrival {
  train: Train
  station: number
  ok: boolean
}
export interface SimOptions {
  /** Casillas por segundo. */
  speed: number
  /** Segundos entre trenes. */
  every: number
  total: number
  /** Probabilidad de tren dorado (vale 2). */
  gold: number
  /** Segundos entre el anuncio del tren y su salida del túnel. */
  lead?: number
}

export class RailSim {
  /** Rama elegida (0 o 1) por nodo. */
  state: number[]
  trains: Train[] = []
  spawned = 0
  correct = 0
  arrived = 0
  /** Fallos, contando doble los dorados. */
  missed = 0
  toggles = 0
  private wait = 0.6
  private last = -1

  constructor(public tree: Tree, public geo: Geometry, public opt: SimOptions, private rnd: () => number = Math.random) {
    this.state = tree.nodes.map(() => (rnd() < 0.5 ? 0 : 1))
  }
  get done() {
    return this.spawned >= this.opt.total && this.trains.length === 0
  }
  toggle(node: number) {
    this.state[node] = 1 - this.state[node]
    this.toggles++
  }
  /** Cambia el tamaño sin que los trenes pierdan su lugar. */
  resize(geo: Geometry) {
    for (const t of this.trains) t.d *= geo.size / this.geo.size
    this.geo = geo
  }
  private spawn(): Train {
    const n = this.tree.stations.length
    let target = Math.floor(this.rnd() * n)
    // Repetir destino no exige mover nada: se evita casi siempre.
    if (target === this.last && this.rnd() < 0.8) target = (target + 1 + Math.floor(this.rnd() * (n - 1))) % n
    this.last = target
    const t: Train = { id: ++this.spawned, target, value: this.rnd() < this.opt.gold ? 2 : 1, route: [this.tree.nodes[0].children[0]], d: -this.geo.size * this.opt.speed * (this.opt.lead ?? 0) }
    this.trains.push(t)
    return t
  }
  update(dt: number, onSpawn: (t: Train) => void, onArrive: (a: Arrival) => void) {
    this.wait -= dt
    // Con la vía vacía no se hace esperar al jugador.
    if (this.trains.length === 0) this.wait = Math.min(this.wait, 1)
    if (this.spawned < this.opt.total && this.wait <= 0) {
      this.wait = this.opt.every
      onSpawn(this.spawn())
    }
    const v = this.geo.size * this.opt.speed * dt
    for (let k = this.trains.length - 1; k >= 0; k--) {
      const t = this.trains[k]
      t.d += v
      for (;;) {
        const at = t.route[t.route.length - 1]
        const e = this.geo.edges[at]!
        if (t.d < e.len) break
        const node = this.tree.nodes[at]
        if (node.kind === 'station') {
          this.trains.splice(k, 1)
          const ok = node.station === t.target
          this.arrived++
          if (ok) this.correct++
          else this.missed += t.value
          onArrive({ train: t, station: node.station!, ok })
          break
        }
        t.d -= e.len
        t.route.push(node.children[this.state[at]])
      }
    }
  }
  /** Posición a `back` píxeles detrás de la cabeza; false si aún no ha salido del túnel. */
  locate(t: Train, back: number, out: { x: number; y: number; a: number }) {
    let d = t.d - back
    let k = t.route.length - 1
    while (d < 0 && k > 0) d += this.geo.edges[t.route[--k]]!.len
    if (d < 0) return false
    along(this.geo.edges[t.route[k]]!, d, out)
    return true
  }
}

/** Cambios que deben estar bien puestos para llegar a una estación (de atrás hacia delante, como en inducción). */
export function requiredSwitches(tree: Tree, station: number) {
  const out: { node: number; branch: number }[] = []
  let at = tree.stations[station]
  while (tree.nodes[at].parent >= 0) {
    const p = tree.nodes[tree.nodes[at].parent]
    if (p.kind === 'switch') out.push({ node: p.id, branch: p.children.indexOf(at) })
    at = p.id
  }
  return out
}

// ── Niveles ────────────────────────────────────────────────────────────────
export interface TrainLevel extends SimOptions {
  stations: number
  /** Muestra el camino activo: ayuda para empezar. */
  guide: boolean
}
export const COLOR_LEVELS = 14
/** Cada nivel añade una estación, más trenes, más seguidos y algo más rápidos. */
export const colorLevel = (k: number): TrainLevel => ({
  stations: k + 2, total: 12 + 3 * k, every: 3.3 - 0.14 * (k - 1), speed: 1.15 + 0.045 * (k - 1), gold: k >= 7 ? 0.12 : 0, guide: k <= 3,
})
export const ideaLevel = (k: number, mix: boolean): TrainLevel => ({
  stations: Math.min(mix ? 8 : 6, k + (mix ? 3 : 2)), total: 9 + 2 * k, every: Math.max(5.5, 10.5 - k), speed: 0.8 + 0.03 * k, gold: 0, lead: 4, guide: k <= 1,
})
/** Sin fallos, tres estrellas; hasta uno, dos; hasta tres, una. */
export const starsFor = (missed: number) => (missed === 0 ? 3 : missed <= 1 ? 2 : missed <= 3 ? 1 : 0)

// Dibujo de «Guardagujas» en canvas. El paisaje y las vías se pintan una vez en una capa aparte;
// cada cuadro solo dibuja lo que se mueve.
import type { Edge, Geometry, RailSim, Train, Tree } from './engine'

export const COLORS = ['#ef5350', '#42a5f5', '#fbc02d', '#26c281', '#ab6bf0', '#fb8c3c', '#26c6da', '#f06fa8']
const LIME = '#a3e635'

interface World { name: string; top: string; low: string; hill: string; tuft: string; tree: 'pino' | 'cactus' | 'nevado' | 'palma'; leaf: string; leaf2: string; bed: string; glow: string }
/** Un paisaje por tramo de niveles. */
export const WORLDS: World[] = [
  { name: 'Bosque', top: '#1b5a3c', low: '#10402b', hill: 'rgba(255,255,255,.035)', tuft: '#2c7a52', tree: 'pino', leaf: '#0c3323', leaf2: '#155239', bed: '#0d2b1f', glow: 'rgba(255,240,180,.10)' },
  { name: 'Desierto', top: '#a8622f', low: '#7c4124', hill: 'rgba(255,220,160,.06)', tuft: '#c07c42', tree: 'cactus', leaf: '#2f5a3a', leaf2: '#3f7549', bed: '#55301c', glow: 'rgba(255,200,120,.16)' },
  { name: 'Nieve', top: '#7795b5', low: '#557391', hill: 'rgba(255,255,255,.10)', tuft: '#a9c1d8', tree: 'nevado', leaf: '#2d4d63', leaf2: '#eef6fc', bed: '#3b546d', glow: 'rgba(255,255,255,.14)' },
  { name: 'Costa de noche', top: '#23305e', low: '#141c3f', hill: 'rgba(160,180,255,.05)', tuft: '#3a4a86', tree: 'palma', leaf: '#1b6b5b', leaf2: '#248a75', bed: '#0e1430', glow: 'rgba(180,200,255,.12)' },
]

interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; r: number; color: string; smoke: boolean }
interface Pop { x: number; y: number; ok: boolean; text: string; life: number }

export interface Scene {
  tree: Tree
  sim: RailSim
  world: number
  guide: boolean
  /** Nombres de estación (modo Ideas); sin ellos se usan letras y colores. */
  names?: string[]
}

export class Renderer {
  private ctx: CanvasRenderingContext2D
  private base = document.createElement('canvas')
  private dpr = 1
  private parts: Particle[] = []
  private pops: Pop[] = []
  /** Posición animada de cada aguja, de 0 a 1, y destello al tocarla. */
  private lever: number[] = []
  private touch: number[] = []
  private pulse: number[] = []
  private clock = 0
  private smoke = 0
  private paths: (Path2D | null)[] = []
  /** Primer tramo de cada rama: la parte que cabe en el disco. */
  private heads: (Path2D | null)[] = []
  private p = { x: 0, y: 0, a: 0 }
  readonly calm = matchMedia('(prefers-reduced-motion: reduce)').matches

  constructor(private cv: HTMLCanvasElement, private scene: Scene) {
    this.ctx = cv.getContext('2d', { alpha: false })!
    this.lever = [...scene.sim.state]
    this.touch = scene.sim.state.map(() => 0)
    this.pulse = scene.tree.stations.map(() => 0)
    this.resize()
  }
  private get geo(): Geometry {
    return this.scene.sim.geo
  }
  /** Radio del disco y escala general. */
  private get R() {
    return this.geo.size * 0.31
  }
  resize() {
    const { w, h, size } = this.geo
    this.dpr = Math.min(2, window.devicePixelRatio || 1)
    for (const c of [this.cv, this.base]) {
      c.width = Math.round(w * this.dpr)
      c.height = Math.round(h * this.dpr)
    }
    const trace = (e: Edge, max = Infinity) => {
      const p = new Path2D()
      p.moveTo(e.xs[0], e.ys[0])
      for (let k = 1; k < e.xs.length && e.at[k - 1] < max; k++) p.lineTo(e.xs[k], e.ys[k])
      return p
    }
    this.paths = this.geo.edges.map((e) => e && trace(e))
    this.heads = this.geo.edges.map((e) => e && trace(e, size))
    this.paintBase()
  }

  private paintBase() {
    const c = this.base.getContext('2d', { alpha: false })!
    const { w, h, size } = this.geo
    const { tree } = this.scene
    const W = WORLDS[this.scene.world]
    // Semilla fija por red: el paisaje no cambia al girar el móvil.
    let seed = tree.nodes.reduce((s, n) => s * 31 + n.cell[0] * 7 + n.cell[1], 7) >>> 0
    const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
    const g = c.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, W.top)
    g.addColorStop(1, W.low)
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    for (let k = 0; k < 9; k++) {
      c.fillStyle = W.hill
      c.beginPath()
      c.ellipse(rnd() * w, rnd() * h, size * (1 + rnd() * 2.4), size * (0.6 + rnd()), rnd() * 0.6 - 0.3, 0, 6.3)
      c.fill()
    }
    c.strokeStyle = W.tuft
    c.lineWidth = 1.5
    c.lineCap = 'round'
    for (let k = 0; k < tree.cols * tree.rows * 1.2; k++) {
      const x = rnd() * w
      const y = rnd() * h
      c.beginPath()
      for (const d of [-3, 0, 3]) { c.moveTo(x + d, y); c.lineTo(x + d * 1.4, y - 4 - (d ? 0 : 2)) }
      c.stroke()
    }
    // Lecho, traviesas y rieles
    c.lineJoin = 'round'
    for (const p of this.paths) if (p) { c.strokeStyle = W.bed; c.lineWidth = size * 0.3; c.stroke(p) }
    const half = size * 0.115
    c.strokeStyle = 'rgba(0,0,0,.42)'
    c.lineWidth = Math.max(2, size * 0.05)
    for (const e of this.geo.edges) {
      if (!e) continue
      const gap = size * 0.135
      let next = gap / 2
      for (let k = 1; k < e.xs.length; k++) {
        const l = e.at[k] - e.at[k - 1]
        if (!l) continue
        const dx = (e.xs[k] - e.xs[k - 1]) / l
        const dy = (e.ys[k] - e.ys[k - 1]) / l
        for (; next <= e.at[k]; next += gap) {
          const x = e.xs[k - 1] + dx * (next - e.at[k - 1])
          const y = e.ys[k - 1] + dy * (next - e.at[k - 1])
          c.beginPath()
          c.moveTo(x - dy * half, y + dx * half)
          c.lineTo(x + dy * half, y - dx * half)
          c.stroke()
        }
      }
    }
    // Dos rieles: línea clara ancha y encima el centro del color del lecho, sin tapar las traviesas del todo.
    const rail = size * 0.13
    for (const e of this.geo.edges) if (e) for (const s of [-1, 1]) {
      c.beginPath()
      for (let k = 0; k < e.xs.length; k++) {
        const a = Math.max(0, k - 1)
        const b = Math.min(e.xs.length - 1, k + 1)
        const l = Math.hypot(e.xs[b] - e.xs[a], e.ys[b] - e.ys[a]) || 1
        const x = e.xs[k] - ((e.ys[b] - e.ys[a]) / l) * (rail / 2) * s
        const y = e.ys[k] + ((e.xs[b] - e.xs[a]) / l) * (rail / 2) * s
        if (k) c.lineTo(x, y)
        else c.moveTo(x, y)
      }
      c.strokeStyle = 'rgba(226,236,232,.62)'
      c.lineWidth = Math.max(1.2, size * 0.026)
      c.stroke()
    }
    // Árboles en las casillas vacías, más densos en el borde
    const used = new Set(tree.nodes.flatMap((n) => n.path.map((q) => q[1] * 100 + q[0])))
    const trees: [number, number, number][] = []
    for (let r = 0; r < tree.rows; r++) for (let q = 0; q < tree.cols; q++) {
      if (used.has(r * 100 + q)) continue
      const edge = !r || !q || r === tree.rows - 1 || q === tree.cols - 1
      const many = Math.floor(rnd() * (edge ? 4 : 2.4))
      for (let k = 0; k < many; k++) trees.push([(q + 0.22 + rnd() * 0.56) * size, (r + 0.4 + rnd() * 0.45) * size, 0.7 + rnd() * 0.5])
    }
    trees.sort((a, b) => a[1] - b[1]).forEach(([x, y, k]) => this.tree(c, W, x, y, size * 0.34 * k))
    // Estaciones (parte fija) y túnel
    tree.stations.forEach((id, k) => this.house(c, this.geo.pos[id].x, this.geo.pos[id].y, k, 1))
    // Viñeta
    const v = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.45, w / 2, h / 2, Math.max(w, h) * 0.72)
    v.addColorStop(0, 'rgba(0,0,0,0)')
    v.addColorStop(1, 'rgba(0,0,0,.34)')
    c.fillStyle = v
    c.fillRect(0, 0, w, h)
  }

  private tree(c: CanvasRenderingContext2D, W: World, x: number, y: number, s: number) {
    c.fillStyle = 'rgba(0,0,0,.2)'
    c.beginPath()
    c.ellipse(x + s * 0.2, y, s * 0.55, s * 0.17, 0, 0, 6.3)
    c.fill()
    if (W.tree === 'pino' || W.tree === 'nevado') {
      c.fillStyle = '#4a3323'
      c.fillRect(x - s * 0.07, y - s * 0.25, s * 0.14, s * 0.27)
      for (let k = 0; k < 3; k++) {
        const b = y - s * (0.18 + k * 0.36)
        const r = s * (0.52 - k * 0.12)
        const tri = (dx: number, top: number, col: string) => { c.fillStyle = col; c.beginPath(); c.moveTo(x - r + dx, b); c.lineTo(x, b - s * top); c.lineTo(x + r * (dx ? 0.1 : 1), b); c.fill() }
        tri(0, 0.62, W.leaf)
        if (W.tree === 'pino') tri(0.01, 0.62, W.leaf2)
        else { c.fillStyle = W.leaf2; c.beginPath(); c.moveTo(x - r * 0.5, b - s * 0.31); c.lineTo(x, b - s * 0.62); c.lineTo(x + r * 0.5, b - s * 0.31); c.lineTo(x, b - s * 0.24); c.fill() }
      }
    } else if (W.tree === 'cactus') {
      c.strokeStyle = W.leaf2
      c.lineCap = 'round'
      c.lineWidth = s * 0.22
      c.beginPath()
      c.moveTo(x, y); c.lineTo(x, y - s)
      c.stroke()
      c.lineWidth = s * 0.15
      c.beginPath()
      c.moveTo(x, y - s * 0.4); c.lineTo(x - s * 0.34, y - s * 0.4); c.lineTo(x - s * 0.34, y - s * 0.72)
      c.moveTo(x, y - s * 0.55); c.lineTo(x + s * 0.32, y - s * 0.55); c.lineTo(x + s * 0.32, y - s * 0.82)
      c.stroke()
    } else {
      c.strokeStyle = '#6b4a33'
      c.lineWidth = s * 0.11
      c.beginPath()
      c.moveTo(x, y); c.quadraticCurveTo(x + s * 0.05, y - s * 0.6, x + s * 0.22, y - s)
      c.stroke()
      c.lineWidth = s * 0.1
      ;[-2.9, -2.2, -1.2, -0.4, 0.2].forEach((a, k) => {
        c.strokeStyle = k % 2 ? W.leaf : W.leaf2
        c.beginPath()
        c.moveTo(x + s * 0.22, y - s)
        c.quadraticCurveTo(x + s * 0.22 + Math.cos(a) * s * 0.35, y - s * 1.2 + Math.sin(a) * s * 0.12, x + s * 0.22 + Math.cos(a) * s * 0.55, y - s * 0.82 + Math.sin(a) * s * 0.25)
        c.stroke()
      })
    }
  }

  color(station: number) {
    return COLORS[station % COLORS.length]
  }
  /** Estación: casa con hastial, puerta, ventanas y rótulo. A partir de la novena, tejado a rayas. */
  private house(c: CanvasRenderingContext2D, x: number, y: number, k: number, scale: number) {
    const s = this.geo.size * 0.4 * scale
    const col = this.color(k)
    const striped = k >= COLORS.length
    c.save()
    c.translate(x, y - s * 0.1)
    c.fillStyle = 'rgba(0,0,0,.28)'
    c.beginPath()
    c.ellipse(s * 0.12, s * 0.86, s * 0.98, s * 0.2, 0, 0, 6.3)
    c.fill()
    // Contorno claro: separa la casa del paisaje con cualquier color.
    const wall = () => { c.beginPath(); c.moveTo(-s * 0.78, s * 0.82); c.lineTo(-s * 0.78, -s * 0.12); c.lineTo(0, -s * 0.86); c.lineTo(s * 0.78, -s * 0.12); c.lineTo(s * 0.78, s * 0.82); c.closePath() }
    wall()
    c.lineJoin = 'round'
    c.strokeStyle = '#f7faf5'
    c.lineWidth = s * 0.2
    c.stroke()
    c.fillStyle = col
    c.fill()
    c.save()
    wall()
    c.clip()
    c.fillStyle = 'rgba(0,0,0,.13)'
    c.fillRect(0, -s, s, s * 2)
    c.restore()
    // Tejado
    c.strokeStyle = striped ? '#1b1b1f' : 'rgba(0,0,0,.42)'
    c.lineWidth = s * 0.2
    c.beginPath()
    c.moveTo(-s * 0.92, -s * 0.02); c.lineTo(0, -s * 0.88); c.lineTo(s * 0.92, -s * 0.02)
    c.stroke()
    if (striped) {
      c.strokeStyle = '#fff'
      c.setLineDash([s * 0.16, s * 0.2])
      c.lineCap = 'butt'
      c.stroke()
      c.setLineDash([])
    }
    // Rótulo
    c.fillStyle = '#fbfdf8'
    c.beginPath()
    c.arc(0, s * 0.12, s * 0.44, 0, 6.3)
    c.fill()
    c.fillStyle = '#14201b'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = `700 ${Math.round(s * 0.62)}px "Instrument Sans", sans-serif`
    c.fillText(letter(k), 0, s * 0.15)
    c.fillStyle = '#ffe9a8'
    c.fillRect(-s * 0.62, s * 0.55, s * 0.24, s * 0.2)
    c.fillRect(s * 0.38, s * 0.55, s * 0.24, s * 0.2)
    c.fillStyle = 'rgba(0,0,0,.5)'
    c.fillRect(-s * 0.16, s * 0.56, s * 0.32, s * 0.26)
    c.restore()
  }

  tapped(node: number) {
    this.touch[node] = 1
  }
  arrived(station: number, ok: boolean, value: number) {
    const s = this.geo.pos[this.scene.tree.stations[station]]
    this.pulse[station] = ok ? 1 : -1
    this.pops.push({ x: s.x, y: s.y, ok, text: ok ? (value > 1 ? '★' : '✓') : '✗', life: 1 })
    if (this.calm || !ok) return
    for (let k = 0; k < (value > 1 ? 30 : 16); k++) {
      const a = Math.random() * Math.PI * 2
      const v = this.geo.size * (0.8 + Math.random() * 2)
      this.parts.push({ x: s.x, y: s.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.7, max: 0.7, r: 1.5 + Math.random() * 2.5, color: value > 1 ? '#fbbf24' : this.color(station), smoke: false })
    }
  }

  frame(dt: number) {
    const { ctx: c, scene } = this
    const { sim, tree } = scene
    const { size } = this.geo
    this.clock += dt
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.drawImage(this.base, 0, 0)
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
    c.lineCap = 'round'
    c.lineJoin = 'round'

    if (scene.guide) {
      // Camino que seguiría un tren si saliera ahora.
      c.strokeStyle = 'rgba(200,255,110,.8)'
      c.lineWidth = Math.max(2, size * 0.045)
      c.setLineDash([size * 0.14, size * 0.16])
      c.lineDashOffset = this.calm ? 0 : -this.clock * size * 0.6
      let at = tree.nodes[0].children[0]
      for (;;) {
        c.stroke(this.paths[at]!)
        if (tree.nodes[at].kind !== 'switch') break
        at = tree.nodes[at].children[sim.state[at]]
      }
      c.setLineDash([])
    }
    this.switches(dt)
    for (const t of sim.trains) this.train(t)
    this.tunnel()
    this.stations(dt)
    this.effects(dt)
  }

  private switches(dt: number) {
    const c = this.ctx
    const { tree, sim } = this.scene
    const R = this.R
    for (const id of tree.switches) {
      this.lever[id] += (sim.state[id] - this.lever[id]) * (this.calm ? 1 : Math.min(1, dt * 20))
      this.touch[id] *= Math.exp(-7 * dt)
      const { x, y } = this.geo.pos[id]
      const r = R * (1 + this.touch[id] * 0.18)
      c.fillStyle = 'rgba(0,0,0,.3)'
      c.beginPath()
      c.arc(x + 1.5, y + 3, r, 0, 6.3)
      c.fill()
      c.fillStyle = '#1d2b25'
      c.beginPath()
      c.arc(x, y, r, 0, 6.3)
      c.fill()
      c.save()
      c.clip()
      const [a, b] = tree.nodes[id].children
      c.lineWidth = R * 0.42
      const l = this.lever[id]
      // La rama inactiva queda tenue; al cambiar, una se apaga mientras la otra se enciende.
      for (const [e, on] of [[a, 1 - l], [b, l]].sort((p, q) => p[1] - q[1])) {
        c.strokeStyle = `rgba(163,230,53,${0.13 + on * 0.87})`
        c.stroke(this.heads[e]!)
      }
      c.restore()
      c.strokeStyle = this.touch[id] > 0.05 ? '#fff' : LIME
      c.lineWidth = Math.max(1.8, R * 0.12)
      c.beginPath()
      c.arc(x, y, r, 0, 6.3)
      c.stroke()
    }
  }

  private stations(dt: number) {
    const c = this.ctx
    const { names, tree } = this.scene
    const { size, w, h } = this.geo
    tree.stations.forEach((id, k) => {
      const { x, y } = this.geo.pos[id]
      const pulse = this.pulse[k]
      this.pulse[k] = Math.abs(pulse) < 0.02 ? 0 : pulse * Math.exp(-4 * dt)
      const shake = pulse < 0 && !this.calm ? Math.sin(this.clock * 60) * 4 * -pulse : 0
      // Se repinta sobre el tren que entra: parece que se mete en la estación.
      this.house(c, x + shake, y, k, 1 + Math.max(0, pulse) * 0.16)
      if (!names) return
      const f = Math.max(10.5, Math.min(14, size * 0.17))
      c.font = `700 ${f}px "Instrument Sans", sans-serif`
      const lines = wrap(c, names[k], Math.max(size * 1.35, 74))
      const bw = Math.max(...lines.map((q) => c.measureText(q).width)) + 12
      const bh = lines.length * f * 1.12 + 6
      const bx = Math.min(w - bw - 3, Math.max(3, x - bw / 2))
      const by = Math.min(h - bh - 3, y + size * 0.36)
      c.fillStyle = pulse < -0.05 ? '#7f1d1d' : pulse > 0.05 ? '#3f6212' : 'rgba(8,14,11,.9)'
      c.beginPath()
      c.roundRect(bx, by, bw, bh, 6)
      c.fill()
      c.fillStyle = '#f3faf0'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      lines.forEach((q, i) => c.fillText(q, bx + bw / 2, by + 3.5 + f * 1.12 * (i + 0.5)))
    })
  }

  private train(t: Train) {
    const c = this.ctx
    const { names, sim } = this.scene
    const s = this.geo.size * 0.15
    const col = names ? '#eef4ea' : this.color(t.target)
    const striped = !names && t.target >= COLORS.length
    // De atrás hacia delante, para que la locomotora quede encima.
    for (let k = 2; k >= 0; k--) {
      if (!sim.locate(t, k * s * 2.35, this.p)) continue
      const { x, y, a } = this.p
      c.save()
      c.translate(x, y)
      c.rotate(a)
      const L = k ? 1.05 : 1.35
      if (k === 0) {
        const beam = c.createLinearGradient(s, 0, s * 5, 0)
        beam.addColorStop(0, 'rgba(255,247,194,.5)')
        beam.addColorStop(1, 'rgba(255,247,194,0)')
        c.fillStyle = beam
        c.beginPath()
        c.moveTo(s, -s * 0.5); c.lineTo(s * 5, -s * 1.6); c.lineTo(s * 5, s * 1.6); c.lineTo(s, s * 0.5)
        c.fill()
      }
      c.fillStyle = 'rgba(0,0,0,.3)'
      c.beginPath()
      c.roundRect(-s * L + 1.5, -s + 2.5, s * 2 * L, s * 2, s * 0.4)
      c.fill()
      c.fillStyle = '#fbfdf8'
      c.beginPath()
      c.roundRect(-s * L, -s, s * 2 * L, s * 2, s * (k ? 0.35 : 0.6))
      c.fill()
      c.fillStyle = t.value > 1 && k ? '#fbbf24' : col
      c.beginPath()
      c.roundRect(-s * L + 1.6, -s + 1.6, s * 2 * L - 3.2, s * 2 - 3.2, s * (k ? 0.25 : 0.5))
      c.fill()
      if (k) {
        c.fillStyle = striped ? '#1b1b1f' : 'rgba(0,0,0,.24)'
        c.fillRect(-s * 0.45, -s + 1.6, s * 0.9, s * 2 - 3.2)
        if (t.value > 1) { c.fillStyle = '#7c4a03'; c.fillRect(-s * 0.25, -s * 0.25, s * 0.5, s * 0.5) }
      } else {
        c.fillStyle = '#fff7c2'
        c.fillRect(s * L - 3, -s * 0.6, 2.6, s * 0.35)
        c.fillRect(s * L - 3, s * 0.25, 2.6, s * 0.35)
      }
      c.restore()
      if (k === 0) {
        // La letra o el número no gira con el tren: siempre se lee.
        c.fillStyle = '#fbfdf8'
        c.beginPath()
        c.arc(x, y, s * 0.82, 0, 6.3)
        c.fill()
        c.fillStyle = '#14201b'
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        c.font = `700 ${Math.round(s * 1.25)}px "Instrument Sans", sans-serif`
        c.fillText(names ? String(t.id) : letter(t.target), x, y + s * 0.08)
      }
    }
  }

  private tunnel() {
    const c = this.ctx
    const { x, y } = this.geo.pos[0]
    const s = this.geo.size
    c.save()
    c.translate(x, y)
    // En vertical el tren sale hacia abajo.
    if (this.scene.tree.rows > this.scene.tree.cols) c.rotate(Math.PI / 2)
    c.fillStyle = '#4b5563'
    c.beginPath()
    c.moveTo(-s * 0.5, s * 0.5)
    c.quadraticCurveTo(-s * 0.5, -s * 0.5, s * 0.02, -s * 0.46)
    c.lineTo(s * 0.2, -s * 0.34); c.lineTo(s * 0.2, s * 0.34); c.lineTo(s * 0.02, s * 0.46)
    c.fill()
    c.fillStyle = '#6b7280'
    c.beginPath()
    c.moveTo(-s * 0.5, -s * 0.1); c.quadraticCurveTo(-s * 0.3, -s * 0.42, s * 0.02, -s * 0.46); c.lineTo(-s * 0.05, -s * 0.05)
    c.fill()
    c.fillStyle = '#e5e7eb'
    c.beginPath()
    c.roundRect(s * 0.1, -s * 0.27, s * 0.13, s * 0.54, s * 0.05)
    c.fill()
    c.fillStyle = '#0a0f0d'
    c.beginPath()
    c.roundRect(-s * 0.04, -s * 0.18, s * 0.2, s * 0.36, s * 0.06)
    c.fill()
    c.restore()
  }

  private effects(dt: number) {
    const c = this.ctx
    const { sim } = this.scene
    const { size, w } = this.geo
    this.smoke -= dt
    if (this.smoke <= 0 && !this.calm) {
      this.smoke = 0.11
      for (const t of sim.trains) if (sim.locate(t, 0, this.p)) this.parts.push({ x: this.p.x, y: this.p.y - size * 0.1, vx: (Math.random() - 0.5) * 8, vy: -size * 0.3, life: 0.9, max: 0.9, r: size * 0.05, color: '#f4f7f2', smoke: true })
    }
    for (let k = this.parts.length - 1; k >= 0; k--) {
      const q = this.parts[k]
      q.life -= dt
      if (q.life <= 0) {
        this.parts[k] = this.parts[this.parts.length - 1]
        this.parts.pop()
        continue
      }
      const f = q.life / q.max
      q.x += q.vx * dt
      q.y += q.vy * dt
      q.vx *= 1 - 2 * dt
      q.vy *= 1 - 2 * dt
      c.globalAlpha = f * (q.smoke ? 0.4 : 0.95)
      c.fillStyle = q.color
      c.beginPath()
      c.arc(q.x, q.y, q.smoke ? q.r * (1 + (1 - f) * 2) : q.r, 0, 6.3)
      c.fill()
    }
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    for (let k = this.pops.length - 1; k >= 0; k--) {
      const q = this.pops[k]
      q.life -= dt * 1.2
      if (q.life <= 0) { this.pops.splice(k, 1); continue }
      c.globalAlpha = Math.min(1, q.life * 2)
      const x = Math.min(w - 16, q.x + size * 0.3)
      const y = Math.max(16, q.y - size * 0.35 - (1 - q.life) * size * 0.3)
      c.fillStyle = q.ok ? '#16a34a' : '#dc2626'
      c.beginPath()
      c.arc(x, y, 13, 0, 6.3)
      c.fill()
      c.fillStyle = '#fff'
      c.font = '700 16px "Instrument Sans", sans-serif'
      c.fillText(q.text, x, y + 1)
    }
    c.globalAlpha = 1
  }
}

export const letter = (k: number) => String.fromCharCode(65 + k)
function wrap(c: CanvasRenderingContext2D, text: string, w: number) {
  const out: string[] = []
  for (const word of text.split(' ')) {
    const last = out[out.length - 1]
    if (last !== undefined && c.measureText(`${last} ${word}`).width <= w) out[out.length - 1] = `${last} ${word}`
    else out.push(word)
  }
  return out
}

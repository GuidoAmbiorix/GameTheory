import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js'
import type { Drill, Rnd, School } from '@/modules/school/types'
import { cap, card, choice, int, list, numbers, pick, span, type Card } from '@/modules/school/kit'
import { spanish, split } from '../adapter'
import raw from './bank.json'
import Figure from './Figure.vue'
import { NAME, THE, VALUE, flip, gain, kpkFen, kpkLegal, kpkWins, material, mates, mobility, sqIndex, sqName, words } from './logic'

/** Posiciones de partidas entre máquinas, comprobadas con Stockfish. */
export interface Puzzle {
  t: 'mate1' | 'mate2' | 'captura' | 'doble' | 'combina' | 'segura'
  f: string
  /** Jugadas correctas. */
  g?: string[]
  /** Variante: solución, o castigo tras la jugada `m`. */
  r?: string[]
  m?: string
  bad?: number
  /** Peones de ventaja que pierde `m`, en centésimas. */
  l?: number
  /** Material que se gana al final de la variante. */
  w?: number
  /** Medias jugadas desde el inicio. */
  ply?: number
}
export const BANK = raw as Puzzle[]
const side = (fen: string) => fen.split(' ')[1] as Color
const WHO = { w: 'Blancas', b: 'Negras' }
const moves = (n: number) => `${n} ${n === 1 ? 'jugada' : 'jugadas'}`

/** Coloca piezas al azar hasta cumplir la condición; null si no lo logra. */
function place(rnd: Rnd, pieces: [PieceSymbol, Color][], turn: Color, ok: (c: Chess) => boolean, tries = 400): Chess | null {
  for (let k = 0; k < tries; k++) {
    const c = new Chess()
    c.clear()
    const used = new Set<string>()
    for (const [type, color] of pieces) {
      let sq = ''
      do sq = sqName(type === 'p' ? span(rnd, 8, 55) : int(rnd, 64)); while (used.has(sq))
      used.add(sq)
      c.put({ type, color }, sq as Square)
    }
    let g: Chess
    try { g = new Chess(c.fen().replace(/ [wb] .*/, ` ${turn} - - 0 1`)) } catch { continue }
    const other = g.findPiece({ type: 'k', color: flip(turn) })[0]
    if (g.attackers(other, turn).length) continue
    if (ok(g)) return g
  }
  return null
}
const solve = (kind: string, q: string, p: Puzzle, tell: (m: string) => string): Drill => ({
  kind, q: `${WHO[side(p.f)]} juegan. ${q}`, fig: { fen: p.f, hero: side(p.f) },
  judge: (m: string) => {
    const good = p.g!.includes(m)
    const c = new Chess(p.f)
    const san = spanish(c.move(split(m)).san)
    return { good, text: good ? tell(m) : `${san} no era. La solución: ${words(p.f, p.r!)}.` }
  },
})
const of = (rnd: Rnd, ...t: Puzzle['t'][]) => pick(rnd, BANK.filter((p) => t.includes(p.t)))
const safety = (kind: string, rnd: Rnd, opening: boolean): Drill | null => {
  const pool = BANK.filter((p) => p.t === 'segura' && (opening ? p.ply! < 16 : p.ply! >= 12))
  const want = rnd() < 0.5 ? 1 : 0
  const p = pick(rnd, pool.filter((x) => x.bad === want))
  if (!p) return null
  const c = new Chess(p.f)
  const san = spanish(c.move(split(p.m!)).san)
  return {
    kind, q: `${WHO[side(p.f)]} piensan jugar ${san}. ¿Aguanta la mejor respuesta?`, fig: { fen: p.f, hero: side(p.f), arrow: p.m },
    options: ['Sí, es segura', 'No, pierde algo'], answer: p.bad ? 1 : 0,
    why: p.bad ? `La respuesta ${words(c.fen(), p.r!)} cuesta cerca de ${String((p.l! / 100).toFixed(1)).replace('.', ',')} peones de ventaja.` : 'Revisa jaques, capturas y amenazas del rival: ninguna le da nada. Stockfish la considera entre las mejores.',
  }
}

const OPEN: Card[] = [
  ['Es tu segunda jugada y nada está atacado. ¿Qué suele ayudar más?', ['Sacar un caballo hacia el centro', 'Sacar la dama a buscar peones', 'Avanzar el peón de torre'], 0, 'Un caballo hacia el centro controla casillas y deja listo el enroque. La dama temprana se vuelve un blanco.'],
  ['¿Por qué se pelea por las cuatro casillas centrales?', ['Desde ahí las piezas llegan a ambos lados', 'Valen más puntos', 'Porque el rey va ahí'], 0, 'Un caballo en el centro alcanza ocho casillas; en la esquina, dos.'],
  ['Ya sacaste caballo y alfil del lado del rey. ¿Qué encaja ahora?', ['Enrocar', 'Mover otra vez el caballo', 'Subir los peones del rey'], 0, 'El enroque guarda al rey y conecta la torre en una sola jugada.'],
  ['En la apertura mueves tres veces la misma pieza sin necesidad. ¿Qué problema crea?', ['El rival saca tres piezas mientras tanto', 'Es ilegal', 'Ninguno'], 0, 'Cada turno es un recurso. Con más piezas en juego, el rival puede atacar antes.'],
  ['El rival ataca pronto con la dama sola. ¿Cuál es la mejor reacción general?', ['Desarrollar atacándola', 'Perseguirla con la dama', 'Ignorar sus amenazas'], 0, 'Cada pieza que sacas con amenaza gana un turno: ella debe moverse otra vez. Pero primero comprueba qué amenaza.'],
  ['¿Cuándo está permitido romper estas reglas de apertura?', ['Cuando el cálculo muestra algo concreto mejor', 'Nunca', 'Cuando me aburren'], 0, 'Son guías para cuando no hay nada forzado. Una captura gratis o un mate mandan más.'],
]
const RULES: Card[] = [
  ['El rey se movió y volvió a su casilla. ¿Puede enrocar?', ['No, nunca más', 'Sí, porque está en su sitio', 'Solo al lado de la dama'], 0, 'Basta con que el rey haya movido una vez. Lo mismo si movió la torre de ese lado.'],
  ['Un peón rival avanza dos casillas y queda al lado del tuyo. ¿Hasta cuándo puedes capturarlo al paso?', ['Solo en la jugada siguiente', 'Cuando quieras', 'Hasta que él mueva otro peón'], 0, 'Es ahora o nunca. Tu peón va a la casilla que el otro saltó.'],
  ['Tu peón llega a la última fila y aún tienes tu dama. ¿Puedes pedir otra?', ['Sí', 'No, solo una por bando', 'Solo una torre'], 0, 'Puedes elegir dama, torre, alfil o caballo, tengas las que tengas.'],
  ['Te toca, no estás en jaque y no tienes ninguna jugada legal. ¿Qué pasa?', ['Tablas por ahogado', 'Pierdes', 'Pasas el turno'], 0, 'El ahogado es empate. Cuidado cuando vas ganando con mucha ventaja.'],
  ['Una pieza clavada delante de su rey, ¿puede dar jaque al rey contrario?', ['Sí, sigue dando jaque', 'No, está anulada', 'Solo si es la dama'], 0, 'El rey no puede entrar en una casilla atacada, aunque la pieza que la ataca esté clavada.'],
  ['La torre está atacada. ¿Puedes enrocar con ella?', ['Sí, si el rey no pasa por casillas atacadas', 'No', 'Solo si está defendida'], 0, 'La restricción es del rey: no puede estar en jaque, ni pasar ni terminar en casilla atacada. La torre sí puede estar atacada.'],
]
const PLANS: Card[] = [
  ['Vas con una torre de ventaja. ¿Qué te conviene en general?', ['Cambiar piezas', 'Cambiar peones', 'Evitar todo cambio'], 0, 'Con menos piezas en el tablero, la ventaja pesa más y hay menos sustos. Los peones te hacen falta para coronar.'],
  ['Un caballo tuyo está en el borde y no hace nada. No hay amenazas. ¿Qué haces?', ['Buscarle una casilla mejor', 'Dejarlo y atacar con el resto', 'Cambiarlo por un peón'], 0, 'Mejorar la peor pieza es un plan fiable cuando no hay nada urgente.'],
  ['¿Dónde rinde más una torre?', ['En una columna sin peones', 'Detrás de su propio peón bloqueado', 'En la esquina'], 0, 'Las torres necesitan líneas libres para entrar en campo contrario.'],
  ['Quedan reyes y peones. ¿Qué papel tiene el rey?', ['Pieza de ataque: al centro', 'Quedarse protegido', 'Vigilar la esquina'], 0, 'Sin damas ni torres casi no hay peligro de mate. El rey activo decide el final.'],
  ['Calculas una combinación. ¿Qué respuestas del rival miras primero?', ['Jaques, capturas y amenazas', 'Las más tranquilas', 'Las que me convienen'], 0, 'Las respuestas forzadas son las que más a menudo refutan un plan, y son pocas.'],
]
const PINS: [string, string, string, string][] = [
  ['r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1', 'b5c7', 'Ataque doble', 'El caballo ataca al rey y a la torre. El rey debe moverse y la torre cae.'],
  ['4k3/8/4n3/8/8/8/3R4/K7 w - - 0 1', 'd2e2', 'Clavada', 'El caballo está en la misma columna que su rey. Moverlo sería ilegal.'],
  ['8/8/8/4k2q/8/8/8/RK6 w - - 0 1', 'a1a5', 'Enfilada', 'El rey está delante y debe apartarse. Detrás aparece la dama.'],
  ['4k3/8/8/8/4N3/8/8/K3R3 w - - 0 1', 'e4d6', 'Jaque a la descubierta', 'Se mueve el caballo y la torre queda dando jaque. Aquí el caballo también lo da: es jaque doble.'],
  ['4k3/8/8/3q4/8/8/8/K2BR3 w - - 0 1', 'd1f3', 'Ataque simple', 'El alfil amenaza la dama, pero ella puede irse. Una sola amenaza se contesta con una jugada.'],
  ['2r3k1/8/8/8/8/6B1/8/K7 w - - 0 1', 'g3d6', 'Ataque simple', 'No hay dos blancos a la vez: el alfil solo pasa a otra casilla activa.'],
]

const MAKE: Record<string, (rnd: Rnd) => Drill | null> = {
  casilla: (rnd) => {
    const hero = pick(rnd, ['w', 'w', 'b'] as Color[])
    const sq = sqName(int(rnd, 64))
    const f = 'abcdefgh'
    const [x, y] = [f.indexOf(sq[0]), Number(sq[1])]
    const wrong = [f[7 - x] + y, sq[0] + (9 - y), f[(x + 1) % 8] + y, sq[0] + ((y % 8) + 1), f[y - 1] + (x + 1)]
    return { kind: 'casilla', q: `Ves el tablero desde el lado de las ${hero === 'w' ? 'blancas' : 'negras'}. ¿Cómo se llama la casilla marcada?`, fig: { fen: new Chess().fen(), hero, mark: sq }, ...choice(rnd, sq, wrong), why: `Columna ${sq[0]}, fila ${sq[1]}: ${sq}. Primero la letra, después el número.` }
  },
  alcance: (rnd) => {
    const type = pick(rnd, ['r', 'b', 'q', 'r', 'b'] as PieceSymbol[])
    return reach('alcance', rnd, type)
  },
  salto: (rnd) => reach('salto', rnd, pick(rnd, ['n', 'n', 'k', 'p'] as PieceSymbol[])),
  estado: (rnd) => {
    const want = int(rnd, 4)
    const kit: [PieceSymbol, Color][] = [['k', 'b'], ['k', 'w'], ['q', 'w'], ...(rnd() < 0.6 ? [['r', 'w'] as [PieceSymbol, Color]] : []), ...(want !== 2 && rnd() < 0.5 ? [['p', 'b'] as [PieceSymbol, Color]] : [])]
    const c = place(rnd, kit, 'b', (g) => (g.isCheckmate() ? 0 : g.isStalemate() ? 2 : g.inCheck() ? 1 : 3) === want, 3000)
    if (!c) return null
    const n = c.moves().length
    return { kind: 'estado', q: 'Juegan negras. ¿Qué ocurre?', fig: { fen: c.fen(), hero: 'w' }, options: ['Jaque mate', 'Jaque', 'Ahogado', 'Nada especial'], answer: want, why: [`El rey está atacado y no hay forma de evitarlo.`, `El rey está atacado, pero hay salida: por ejemplo ${spanish(c.moves()[0] ?? '')}.`, 'El rey no está atacado y no queda ninguna jugada legal: tablas.', `El rey no está atacado y quedan ${moves(n)}.`][want] }
  },
  enroque: (rnd) => {
    const guard: [PieceSymbol, string][] = [[pick(rnd, ['r', 'b', 'q', 'n'] as PieceSymbol[]), sqName(span(rnd, 16, 62))]]
    if (rnd() < 0.25) guard.push(['b', 'x'])
    const c = new Chess('4k3/8/8/8/8/8/5PPP/4K2R w K - 0 1')
    if (rnd() < 0.6) c.remove(pick(rnd, ['f2', 'g2']) as Square)
    if (rnd() < 0.5) c.remove('f2')
    const [t, sq] = guard[0]
    if (c.get(sq as Square)) return null
    c.put({ type: t, color: 'b' }, sq as Square)
    if (guard[1]) c.put({ type: 'b', color: 'w' }, 'f1')
    let g: Chess
    try { g = new Chess(c.fen()) } catch { return null }
    const can = g.moves().includes('O-O')
    if (can && rnd() < 0.5) return null
    const hit = (s: string) => g.attackers(s as Square, 'b').length > 0
    const why = guard[1] ? 'Hay una pieza entre el rey y la torre.' : hit('e1') ? 'El rey está en jaque: así no se enroca.' : hit('f1') ? 'El rey pasaría por f1, que está atacada.' : hit('g1') ? 'El rey terminaría en g1, que está atacada.' : 'Camino libre, sin jaque y sin casillas atacadas en el recorrido del rey.'
    return { kind: 'enroque', q: 'Ni el rey ni la torre se han movido. ¿Pueden enrocar las blancas ahora?', fig: { fen: g.fen() }, options: ['Sí', 'No'], answer: can ? 0 : 1, why }
  },
  reglas: (rnd) => card('reglas', rnd, RULES),
  material: (rnd) => {
    const p = pick(rnd, BANK)
    const { w, b } = material(p.f)
    const d = w - b
    const show = (x: number) => (x === 0 ? 'Igualado' : `${x > 0 ? 'Blancas' : 'Negras'} +${Math.abs(x)}`)
    return { kind: 'material', q: '¿Quién tiene más material y por cuánto?', fig: { fen: p.f }, ...choice(rnd, show(d), [d + 1, d - 1, -d || 2, d + 2, d - 3].map(show)), why: `Blancas ${w}, negras ${b}. Peón 1, caballo y alfil 3, torre 5, dama 9. Más rápido: tacha piezas iguales y cuenta solo lo que sobra.` }
  },
  cambio: (rnd) => {
    const p = pick(rnd, BANK)
    const c = new Chess(p.f)
    const caps = c.moves({ verbose: true }).filter((m) => m.captured && !m.promotion && !m.isEnPassant() && c.attackers(m.to, flip(c.turn())).length)
    const m = caps.length ? pick(rnd, caps) : null
    if (!m) return null
    const got = VALUE[m.captured!]
    c.move(m)
    const lost = gain(c, m.to)
    const net = got - lost
    const answer = net > 0 ? 0 : net === 0 ? 1 : 2
    if (answer === 2 && rnd() < 0.55) return null
    return { kind: 'cambio', q: `Cuenta solo los cambios en ${m.to}. Si se juega ${spanish(m.san)}, ¿qué resulta?`, fig: { fen: p.f, hero: side(p.f), arrow: m.lan }, options: ['Gana material', 'Queda igual', 'Pierde material'], answer, why: `Capturas ${got === 1 ? '1 punto' : `${got} puntos`} (${NAME[m.captured!]})${lost ? ` y después te recuperan ${lost}` : '; volver a capturar ahí no le da nada'}. Saldo: ${net > 0 ? '+' : net < 0 ? '−' : ''}${Math.abs(net)}. Se supone que cada uno captura con su pieza más barata y para cuando le conviene.` }
  },
  cuelga: (rnd) => { const p = of(rnd, 'captura'); return p && solve('cuelga', 'Hay una captura que gana material.', p, () => `${words(p.f, p.r!)}. Ganas ${p.w} ${p.w === 1 ? 'punto' : 'puntos'} de material.`) },
  mate1: (rnd) => {
    const p = of(rnd, 'mate1')
    return p && { kind: 'mate1', q: `${WHO[side(p.f)]} juegan y dan mate en una.`, fig: { fen: p.f, hero: side(p.f) }, judge: (m: string) => {
      const c = new Chess(p.f)
      const all = mates(c).map((x) => spanish(x.san))
      const san = spanish(c.move(split(m)).san)
      return c.isCheckmate() ? { good: true, text: `${san}: el rey está atacado y no tiene casilla, ni se puede tapar o capturar.` } : { good: false, text: `${san}${c.inCheck() ? ' da jaque, pero hay salida' : ' no da jaque'}. Mate con ${list(all)}.` }
    } }
  },
  mate2: (rnd) => { const p = of(rnd, 'mate2'); return p && solve('mate2', 'Hay mate en dos. Encuentra la primera.', p, () => `${words(p.f, p.r!)}. Es la única que da mate en dos.`) },
  tactica: (rnd) => { const p = of(rnd, 'doble', 'combina'); return p && solve('tactica', 'Gana material.', p, () => `${words(p.f, p.r!)}. ${p.t === 'doble' ? 'Tu pieza ataca dos cosas a la vez.' : 'La ganancia llega unas jugadas después.'}`) },
  tema: (rnd) => {
    const [fen, m, right, why] = pick(rnd, PINS)
    return { kind: 'tema', q: '¿Qué tipo de golpe es la jugada de la flecha?', fig: { fen, arrow: m }, ...choice(rnd, right, ['Ataque doble', 'Clavada', 'Enfilada', 'Jaque a la descubierta', 'Ataque simple']), why }
  },
  segura: (rnd) => safety('segura', rnd, false),
  apertura: (rnd) => safety('apertura', rnd, true),
  principios: (rnd) => card('principios', rnd, OPEN),
  plan: (rnd) => card('plan', rnd, PLANS),
  peor: (rnd) => {
    const p = pick(rnd, BANK)
    if (new Chess(p.f).inCheck()) return null
    const m = mobility(p.f)
    if (m.length < 3 || m[1].n - m[0].n < 2) return null
    const nm = (x: (typeof m)[number]) => `${cap(THE[x.type])} de ${x.sq}`
    return { kind: 'peor', q: `Juegan ${WHO[side(p.f)].toLowerCase()}. ¿Cuál de estas piezas tiene menos jugadas?`, fig: { fen: p.f, hero: side(p.f) }, ...choice(rnd, nm(m[0]), m.slice(1).map(nm)), why: `${m.slice(0, 4).map((x) => `${nm(x)}: ${x.n}`).join('. ')}. Pocas jugadas suele significar pieza por mejorar, aunque a veces cumple una defensa importante.` }
  },
  cuadro: (rnd) => {
    const file = int(rnd, 8)
    const rank = span(rnd, 2, 5)
    const p = rank * 8 + file
    const wk = file < 4 ? 7 : 0
    const bk = span(rnd, 1, 6) * 8 + int(rnd, 8)
    const turn = pick(rnd, ['w', 'b'] as Color[])
    if (!kpkLegal(wk, bk, p, turn)) return null
    const need = 7 - rank
    const far = Math.max(Math.abs((bk & 7) - file), 7 - (bk >> 3))
    // El rey alcanza la casilla de coronación una jugada después que el peón, como mucho.
    const inside = far <= need + (turn === 'b' ? 1 : 0)
    if (inside === kpkWins(wk, bk, p, turn) || Math.abs(far - need) > 2 || kpkNear(bk, p)) return null
    return { kind: 'cuadro', q: `Juegan ${turn === 'w' ? 'blancas' : 'negras'}. El peón corre solo. ¿Lo alcanza el rey negro?`, fig: { fen: kpkFen(wk, bk, p, turn) }, options: ['Sí, lo alcanza', 'No, corona'], answer: inside ? 0 : 1, why: `Al peón le faltan ${need} pasos. El rey está a ${far} de la casilla de coronación${turn === 'b' ? ' y mueve primero' : ''}: ${inside ? 'llega a tiempo' : 'llega tarde'}. Es la regla del cuadrado.` }
  },
  reyypeon: (rnd) => {
    const file = int(rnd, 8)
    const rank = span(rnd, 2, 5)
    const p = rank * 8 + file
    const around = (d: number) => { const f = file + span(rnd, -d, d); const r = rank + span(rnd, -1, d); return f < 0 || f > 7 || r < 0 || r > 7 ? -1 : r * 8 + f }
    const [wk, bk] = [around(2), around(3)]
    const turn = pick(rnd, ['w', 'b'] as Color[])
    if (wk < 0 || bk < 0 || !kpkLegal(wk, bk, p, turn)) return null
    const win = kpkWins(wk, bk, p, turn)
    if (win !== rnd() < 0.5) return null
    const c = new Chess(kpkFen(wk, bk, p, turn))
    if (c.isGameOver()) return null
    let tip = ''
    if (turn === 'w') {
      const best = win && c.moves({ verbose: true }).find((m) => m.promotion || (() => { const [k, q] = m.piece === 'k' ? [sqIndex(m.to), p] : [wk, sqIndex(m.to)]; return kpkWins(k, bk, q, 'b') })())
      tip = best ? `Gana, por ejemplo, ${spanish(best.san)}.` : 'Ninguna jugada blanca gana.'
    } else {
      const hold = !win && c.moves({ verbose: true }).find((m) => m.captured || !kpkWins(wk, sqIndex(m.to), p, 'w'))
      tip = hold ? `Aguanta con ${spanish(hold.san)}.` : 'Todas las jugadas negras pierden.'
    }
    const front = (wk >> 3) - rank
    const lone = file === 0 || file === 7
    return { kind: 'reyypeon', q: `Juegan ${turn === 'w' ? 'blancas' : 'negras'}, sin errores de nadie. ¿Resultado?`, fig: { fen: kpkFen(wk, bk, p, turn) }, options: ['Ganan blancas', 'Tablas'], answer: win ? 0 : 1, why: `${tip} ${lone ? 'Con peón de torre, el rey negro en la esquina suele salvarse.' : front > 0 ? 'El rey blanco va por delante de su peón: es lo que más ayuda.' : 'El rey blanco no va por delante de su peón: es más difícil.'}` }
  },
}
const kpkNear = (bk: number, p: number) => Math.abs((bk & 7) - (p & 7)) <= 1 && Math.abs((bk >> 3) - (p >> 3)) <= 1

function reach(kind: string, rnd: Rnd, type: PieceSymbol): Drill | null {
  const c = place(rnd, [['k', 'w'], ['k', 'b'], [type === 'k' ? 'r' : type, 'w'], ['p', 'w'], ['p', 'b'], ['n', 'b'], ['p', 'b']], 'w', (g) => !g.inCheck())
  if (!c) return null
  const at = c.findPiece({ type, color: 'w' })[0]
  if (type === 'p' && at[1] === '7') return null
  const m = c.moves({ square: at, verbose: true })
  if (!m.length) return null
  const cap = m.filter((x) => x.captured).length
  return { kind, q: `¿Cuántas jugadas legales tiene ${THE[type]} ${'rq'.includes(type) ? 'blanca' : 'blanco'} de ${at}?`, fig: { fen: c.fen(), mark: at }, ...numbers(rnd, m.length, pick(rnd, [1, 2]), 0), why: `Puede ir a ${list(m.map((x) => x.to))}.${cap ? ` ${cap === 1 ? 'Una es captura' : `${cap} son capturas`}.` : ''} Se detiene antes de una pieza propia y puede capturar la primera rival.` }
}

const E = '4k3/8/8/8/3X4/8/8/4K3 w - - 0 1'
const school: School = {
  id: 'chess', name: 'Ajedrez', word: 'JAQUE',
  lede: 'Desde el nombre de las casillas hasta calcular un mate en dos y ganar un final. JAQUE son las cinco preguntas que evitan la mayoría de los errores.',
  branches: [
    { letter: 'J', name: 'Jaques', question: '¿Qué jaques y capturas hay, míos y suyos?', ideas: [
      { id: 'forzadas', title: 'Primero lo forzado', rule: 'Jaques, capturas, amenazas. En ese orden.', why: 'Dejan pocas respuestas al rival. Son fáciles de calcular y ahí se esconden casi todas las combinaciones.', module: 'mate1' },
      { id: 'mate1', title: 'El mate manda', rule: 'Atacado, sin casilla, sin tapa, sin captura.', why: 'Las cuatro condiciones a la vez son mate. Comprueba las cuatro antes de celebrarlo y antes de asustarte.', module: 'mate1' },
      { id: 'mate2', title: 'Mate en dos', rule: 'Mi jugada, todas sus respuestas, mi mate.', why: 'Tiene que funcionar contra cada respuesta, no contra la que te gustaría.', module: 'mate2' },
      { id: 'ahogado', title: 'Cuidado con el ahogado', rule: 'Sin jaque y sin jugadas: tablas.', why: 'Es la forma más dolorosa de perder una ventaja enorme.', module: 'jaque' },
    ] },
    { letter: 'A', name: 'Amenaza', question: '¿Qué quiere hacer con su última jugada?', ideas: [
      { id: 'paso', title: 'Si yo pasara, ¿qué haría?', rule: 'Dale el turno en tu cabeza.', why: 'Imaginar que juega dos veces seguidas descubre su plan sin tener que adivinarlo.', module: 'segura' },
      { id: 'doble', title: 'El ataque doble', rule: 'Una pieza, dos blancos.', why: 'Solo se puede salvar uno por turno. Caballos y damas son los que más lo hacen.', module: 'golpes' },
      { id: 'linea', title: 'Clavada y enfilada', rule: 'Dos piezas en línea: mira la de atrás.', why: 'Clavada: la de delante no puede o no debe moverse. Enfilada: la valiosa está delante y al irse descubre a la otra.', module: 'golpes' },
    ] },
    { letter: 'Q', name: 'Qué cuelga', question: '¿Qué pieza quedó sin defensa suficiente?', ideas: [
      { id: 'valor', title: 'Cuánto vale cada una', rule: '1, 3, 3, 5, 9.', why: 'Peón, caballo, alfil, torre, dama. Es una guía para cambios; la posición puede cambiar el valor real.', module: 'valor' },
      { id: 'cuenta', title: 'Cuenta atacantes y defensas', rule: 'Captura primero la pieza más barata.', why: 'El número solo no basta: importa qué se entrega en cada captura. Para cuando seguir te cueste.', module: 'cambios' },
      { id: 'gratis', title: 'Lo que está gratis', rule: 'Cada turno: ¿algo suelto, suyo o mío?', why: 'Entre principiantes, la mayoría de las partidas se decide por piezas regaladas.', module: 'cambios' },
    ] },
    { letter: 'U', name: 'Ubicación', question: '¿Qué pieza mía trabaja menos?', ideas: [
      { id: 'salir', title: 'Saca todas las piezas', rule: 'Centro, desarrollo, enroque.', why: 'En la apertura casi nunca hay nada mejor. Quien tiene más piezas activas ataca antes.', module: 'apertura' },
      { id: 'peor', title: 'Mejora la peor', rule: 'Sin urgencias, mueve a la que menos hace.', why: 'Es un plan simple cuando no ves ninguno. Las torres buscan columnas abiertas, los caballos el centro.', module: 'ubicacion' },
      { id: 'rey', title: 'El rey trabaja al final', rule: 'Sin damas, rey al centro.', why: 'Escondido al principio, atacante al final. Delante de su peón, decide.', module: 'finales' },
      { id: 'cuadrado', title: 'La regla del cuadrado', rule: 'Rey dentro del cuadrado, peón alcanzado.', why: 'Evita contar jugada por jugada. Compara los pasos del peón con los del rey hasta la casilla de coronación.', module: 'finales' },
    ] },
    { letter: 'E', name: 'Examina', question: '¿Cuál es su mejor respuesta a mi jugada?', ideas: [
      { id: 'antes', title: 'Antes de soltar la pieza', rule: 'Hecha la jugada, busca su mejor golpe.', why: 'Es minimax a mano: elige la jugada cuya peor consecuencia sea la mejor.', module: 'segura' },
      { id: 'cambia', title: 'Qué dejas de defender', rule: 'Al mover, algo queda atrás.', why: 'Una pieza que se va abre líneas y abandona casillas. Muchos errores están ahí.', module: 'segura' },
      { id: 'simplifica', title: 'Con ventaja, simplifica', rule: 'Cambia piezas, conserva peones.', why: 'Menos piezas, menos sorpresas. Los peones son los que después coronan.', module: 'ubicacion' },
    ] },
  ],
  decide: { title: 'Y para decidir', lede: 'Baja y detente en la primera que se cumpla.', rungs: [
    { q: '¿Hay mate?', a: 'Mío, lo doy. Suyo, lo evito.' },
    { q: '¿Hay algo que ganar sin castigo?', a: 'Captura, ataque doble, clavada.' },
    { q: '¿Tengo algo en peligro?', a: 'Muevo, defiendo o creo una amenaza mayor.' },
    { q: '¿Me faltan piezas por sacar?', a: 'Desarrollo y enroco.' },
    { q: '¿Cuál es mi peor pieza?', a: 'La mejoro.' },
    { q: 'Y siempre, antes de soltar:', a: '¿cuál es su mejor respuesta?' },
  ] },
  modules: [
    { id: 'tablero', stage: 'Desde cero', title: 'El tablero', goal: 'Nombrar cualquier casilla y colocar las piezas.', drills: ['casilla'], steps: [
      { text: 'El tablero tiene 8 columnas, de la a a la h, y 8 filas, de la 1 a la 8. Cada casilla se nombra con letra y número.', fig: { fen: new Chess().fen(), mark: 'e4' } },
      { text: 'La marcada es e4. Cada jugador tiene una casilla clara en su esquina derecha.', fig: { fen: new Chess().fen(), mark: 'e4' } },
      { text: 'En las esquinas, torres. Al lado, caballos y después alfiles. La dama va en la casilla de su color: la blanca en d1, clara. El rey, en la que queda.', fig: { fen: new Chess().fen() } },
      { text: 'Las blancas empiezan. Luego se alterna una jugada cada uno, sin pasar nunca.', fig: { fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1', arrow: 'e2e4' } },
    ] },
    { id: 'lineas', stage: 'Desde cero', title: 'Torre, alfil y dama', goal: 'Ver hasta dónde llegan las piezas de línea.', drills: ['alcance'], steps: [
      { text: 'La torre se mueve en línea recta por filas y columnas, todo lo que quiera. Tócala para ver adónde llega.', fig: { fen: E.replace('X', 'R'), free: true } },
      { text: 'El alfil, en diagonal. Nunca cambia de color de casilla. Tócalo.', fig: { fen: E.replace('X', 'B'), free: true } },
      { text: 'La dama combina torre y alfil. Es la más fuerte.', fig: { fen: E.replace('X', 'Q'), free: true } },
      { text: 'Ninguna salta. Se detienen antes de una pieza propia. Si la primera es rival, pueden capturarla y ocupar su lugar.', fig: { fen: '4k3/8/3p4/8/1P1R2n1/8/8/4K3 w - - 0 1', free: true } },
    ] },
    { id: 'pasos', stage: 'Desde cero', title: 'Caballo, rey y peón', goal: 'Dominar los tres movimientos que más confunden.', drills: ['salto'], steps: [
      { text: 'El caballo va dos casillas en línea recta y una al lado, formando una L. Es el único que salta. Tócalo.', fig: { fen: E.replace('X', 'N'), free: true } },
      { text: 'Siempre cae en el color contrario al que ocupaba. En el centro tiene ocho destinos; en la esquina, dos.', fig: { fen: '4k3/8/8/8/8/8/8/N3K3 w - - 0 1', free: true } },
      { text: 'El rey, una casilla en cualquier dirección. Nunca puede entrar donde lo atacan.', fig: { fen: '4k3/8/8/8/3K4/8/8/8 w - - 0 1', free: true } },
      { text: 'El peón avanza de frente, una casilla. Desde su posición inicial puede avanzar dos.', fig: { fen: '4k3/8/8/8/8/8/3P4/4K3 w - - 0 1', free: true } },
      { text: 'Pero captura en diagonal, una casilla hacia delante. De frente no captura: si hay algo, queda bloqueado.', fig: { fen: '4k3/8/8/8/2p1p3/3P4/8/4K3 w - - 0 1', free: true } },
    ] },
    { id: 'jaque', stage: 'Desde cero', title: 'Jaque, mate y ahogado', goal: 'Distinguir los tres sin dudar.', drills: ['estado'], steps: [
      { text: 'Jaque: el rey está atacado. Hay que resolverlo ya, de una de tres maneras: mover el rey, tapar o capturar.', fig: { fen: '4k3/8/8/8/8/8/4R3/4K3 b - - 0 1' } },
      { text: 'Jaque mate: está atacado y ninguna de las tres sirve. Se acabó. Aquí sus propios peones lo encierran.', fig: { fen: 'R5k1/5ppp/8/8/8/8/8/4K3 b - - 0 1' } },
      { text: 'Ahogado: no está atacado, pero no tiene ninguna jugada legal. Es empate.', fig: { fen: 'k7/2Q5/8/8/8/8/8/4K3 b - - 0 1' } },
      { text: 'El rey nunca se captura. La partida acaba antes, en el mate.' },
      { text: 'También es empate si se repite tres veces la posición, si no queda material para dar mate, o si pasan 50 jugadas por bando sin capturas ni peones.' },
    ] },
    { id: 'especiales', stage: 'Desde cero', title: 'Tres jugadas especiales', goal: 'Enrocar, capturar al paso y coronar.', drills: ['enroque', 'reglas'], steps: [
      { text: 'Enroque: el rey va dos casillas hacia la torre y la torre salta a su otro lado. Es la única jugada de dos piezas. Toca el rey.', fig: { fen: '4k3/8/8/8/8/8/5PPP/4K2R w K - 0 1', free: true } },
      { text: 'Condiciones: ni rey ni torre se han movido, no hay piezas en medio, el rey no está en jaque, y no pasa ni termina en casilla atacada.', fig: { fen: '4kr2/8/8/8/8/8/6PP/4K2R w K - 0 1' } },
      { text: 'Al paso: si un peón rival avanza dos y queda junto al tuyo, puedes capturarlo como si hubiera avanzado una. Solo en la jugada siguiente.', fig: { fen: '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1', free: true } },
      { text: 'Coronación: el peón que llega al final se cambia por dama, torre, alfil o caballo. Casi siempre dama.', fig: { fen: '8/P6k/8/8/8/8/8/4K3 w - - 0 1' } },
    ] },
    { id: 'valor', stage: 'Qué cuelga', title: 'Cuánto vale cada pieza', goal: 'Saber de un vistazo quién tiene más.', drills: ['material'], steps: [
      { text: 'Peón 1, caballo 3, alfil 3, torre 5, dama 9. El rey no tiene precio.' },
      { text: 'Sirve para decidir cambios. Dar un caballo por un alfil es parejo; dar una torre por un caballo cuesta 2.' },
      { text: 'Para contar rápido, no sumes todo. Empareja piezas iguales y mira qué sobra.', fig: { fen: '2r3k1/5ppp/8/8/8/8/3B1PPP/3R2K1 w - - 0 1' } },
      { text: 'Aquí las torres y los peones se tachan. A las blancas les sobra un alfil: +3.', fig: { fen: '2r3k1/5ppp/8/8/8/8/3B1PPP/3R2K1 w - - 0 1' } },
      { text: 'Es una guía. Un peón a punto de coronar o un rey desprotegido pueden valer más que una torre.' },
    ] },
    { id: 'cambios', stage: 'Qué cuelga', title: 'Capturas y cambios', goal: 'Ver si una captura gana, iguala o pierde.', drills: ['cambio', 'cuelga'], steps: [
      { text: 'Una pieza atacada y sin defensa está colgada. Aquí la torre captura el caballo gratis.', fig: { fen: '4k3/8/8/3n4/8/8/8/3RK3 w - - 0 1', arrow: 'd1d5' } },
      { text: 'Si está defendida, calcula el cambio. Torre por caballo: ganas 3 y pierdes 5. No.', fig: { fen: '4k3/8/4p3/3n4/8/8/8/3RK3 w - - 0 1', arrow: 'd1d5' } },
      { text: 'Con varios atacantes, empieza por el más barato. Y recuerda que cualquiera puede parar cuando seguir le cueste.' },
      { text: 'Haz la pregunta en ambos sentidos cada turno: ¿qué tiene suelto él?, ¿qué tengo suelto yo?' },
      { text: 'Y una comprobación: una pieza «gratis» puede ser un cebo. Mira qué pasa después de tomarla.' },
    ] },
    { id: 'mate1', stage: 'Jaques', title: 'Mate en una', goal: 'Encontrar el mate cuando existe.', drills: ['mate1'], steps: [
      { text: 'Recorre todos los jaques. Suelen ser pocos y uno de ellos puede acabar la partida.' },
      { text: 'Para cada jaque: ¿puede huir?, ¿puede tapar?, ¿puede capturar? Tres noes son mate.', fig: { fen: '6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1', arrow: 'a1a8' } },
      { text: 'Los patrones ayudan. Este es el pasillo: el rey encerrado por sus propios peones.', fig: { fen: '6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1', arrow: 'a1a8' } },
      { text: 'Otro: la dama pegada al rey y defendida por otra pieza. No puede capturarla ni escapar.', fig: { fen: '6k1/5ppp/8/8/8/8/1B4Q1/4K3 w - - 0 1', arrow: 'g2g7' } },
    ] },
    { id: 'golpes', stage: 'Amenaza', title: 'Golpes tácticos', goal: 'Reconocer ataque doble, clavada y enfilada.', drills: ['tema', 'tactica'], steps: [
      { text: 'Ataque doble: una pieza amenaza dos cosas. Solo se salva una. Este caballo da jaque y ataca la torre.', fig: { fen: 'r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1', arrow: 'b5c7' } },
      { text: 'Clavada: la pieza de delante protege a su rey y no puede moverse. Atácala otra vez y caerá.', fig: { fen: '4k3/8/4n3/8/8/8/8/K3R3 b - - 0 1' } },
      { text: 'Enfilada: la valiosa está delante. Se aparta y pierdes de vista lo de detrás.', fig: { fen: '8/8/8/4k2q/8/8/8/RK6 w - - 0 1', arrow: 'a1a5' } },
      { text: 'Descubierta: mueves una pieza y la de atrás ataca. La que se mueve puede crear otra amenaza gratis.', fig: { fen: '4k3/8/8/8/4N3/8/8/K3R3 w - - 0 1', arrow: 'e4d6' } },
      { text: 'Señales de que hay algo: rey expuesto, piezas sin defensa, piezas alineadas. Si ves dos de ellas, busca.' },
    ] },
    { id: 'segura', stage: 'Examina', title: '¿Es segura?', goal: 'Comprobar la respuesta antes de mover.', drills: ['segura'], steps: [
      { text: 'Ya elegiste jugada. No la sueltes. Imagínala hecha y ponte del otro lado del tablero.' },
      { text: 'Busca su mejor jaque, su mejor captura y su mejor amenaza. Tres miradas, diez segundos.' },
      { text: 'Pregunta también qué dejaste: ¿defendía algo la pieza que moviste?, ¿abriste una línea hacia tu rey?' },
      { text: 'Si encuentras un golpe que no puedes contestar, cambia de jugada. Es exactamente minimax: suponer que el otro jugará lo que más te duele.' },
    ] },
    { id: 'apertura', stage: 'Ubicación', title: 'Los primeros diez movimientos', goal: 'Salir de la apertura con una posición sana.', drills: ['principios', 'apertura'], steps: [
      { text: 'Tres metas: controlar el centro, sacar caballos y alfiles, y enrocar. En la mayoría de aperturas se busca eso.', fig: { fen: 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4' } },
      { text: 'Evita mover dos veces la misma pieza, sacar pronto la dama y adelantar peones de los bordes sin motivo.' },
      { text: 'No memorices variantes largas al principio. Entender por qué sale cada pieza dura más.' },
      { text: 'Y aun en la jugada 3, haz las cinco preguntas. Este ataque a f7 gana a quien no mira la amenaza.', fig: { fen: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3', arrow: 'h5f7' } },
    ] },
    { id: 'ubicacion', stage: 'Ubicación', title: 'Jugar sin nada urgente', goal: 'Tener siempre un plan sencillo.', drills: ['peor', 'plan'], steps: [
      { text: 'No hay mate, ni capturas, ni amenazas. Pregunta: ¿cuál de mis piezas hace menos?' },
      { text: 'Caballos hacia el centro, alfiles en diagonales libres, torres en columnas sin peones, y la dama donde no la persigan.', fig: { fen: '3r2k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1' } },
      { text: 'Con ventaja de material, cambia piezas y conserva peones. Con desventaja, al revés: evita cambios y complica.' },
      { text: 'La cantidad de jugadas de una pieza es una pista, no una sentencia. A veces una pieza quieta sostiene toda la defensa.' },
    ] },
    { id: 'mate2', stage: 'Jaques', title: 'Mate en dos', goal: 'Calcular contra cualquier respuesta.', drills: ['mate2', 'mate1'], steps: [
      { text: 'Ahora el árbol tiene tres pisos: tu jugada, su respuesta y tu mate.' },
      { text: 'Empieza por jugadas que le dejen una o dos respuestas. Así el árbol cabe en la cabeza.' },
      { text: 'También funciona hacia atrás: ¿qué posición sería mate?, ¿qué me falta para llegar a ella?' },
      { text: 'No descartes un sacrificio porque duela. Si el rey queda sin salida, el material no importa.' },
    ] },
    { id: 'finales', stage: 'Ubicación', title: 'Rey y peón', goal: 'Saber cuándo un peón gana la partida.', drills: ['cuadro', 'reyypeon'], steps: [
      { text: 'Un peón de más basta para ganar si corona. Primera pregunta: ¿puede correr solo?', fig: { fen: '8/8/8/8/P6k/8/8/7K w - - 0 1' } },
      { text: 'Dibuja un cuadrado desde el peón hasta su última fila. Si el rey rival entra en él, lo alcanza. Aquí queda fuera: corona.', fig: { fen: '8/8/8/8/P6k/8/8/7K w - - 0 1' } },
      { text: 'Si no puede correr, el rey debe abrir camino. Va por delante de su peón, no detrás.', fig: { fen: '8/8/8/4k3/8/4K3/4P3/8 b - - 0 1' } },
      { text: 'Oposición: los reyes frente a frente con una casilla en medio. Quien no tiene que mover la gana, porque el otro debe ceder el paso. Aquí mueven negras y pierden.', fig: { fen: '8/8/8/4k3/8/4K3/4P3/8 b - - 0 1' } },
      { text: 'La misma posición con turno de blancas es tablas. Un solo turno cambia el resultado.', fig: { fen: '8/8/8/4k3/8/4K3/4P3/8 w - - 0 1' } },
      { text: 'Con peón de torre, si el rey rival llega a la esquina, suele ser tablas: no se le puede sacar.', fig: { fen: 'k7/8/1K6/P7/8/8/8/8 w - - 0 1' } },
    ] },
    { id: 'todo', stage: 'Todo junto', title: 'JAQUE completo', goal: 'Resolver sin que te digan qué buscar.', drills: ['tactica', 'segura', 'mate1', 'cuelga', 'cambio', 'mate2', 'segura', 'reyypeon'], steps: [
      { text: 'Jaques, Amenaza, Qué cuelga, Ubicación, Examina. Al principio tardas un minuto; con práctica, unos segundos.' },
      { text: 'La letra que más partidas salva es la última. Un buen jugador no es quien ve más lejos, sino quien falla menos cerca.' },
      { text: 'Después de cada partida usa «Revisar mis jugadas». Para cada error, pregunta: ¿qué letra me habría avisado?' },
    ] },
  ],
  note: 'Los problemas salen de partidas entre máquinas y se comprobaron con Stockfish. Los finales de rey y peón se resuelven por completo. Los principios de apertura y de plan son costumbre probada, no leyes.',
  after: 'El entrenador muestra jaques, piezas en peligro y tu pieza menos activa. No calcula varias jugadas: para eso está «¿Qué piensa la máquina?».',
  Figure,
  make: (kind, rnd) => MAKE[kind](rnd),
}
export default school

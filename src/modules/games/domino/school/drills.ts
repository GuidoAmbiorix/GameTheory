import { simple, rate } from '../bot'
import { ALL, apply, dealHands, ends, legal, newHand, pips, same, sameMove, type DMove, type DState, type Seat, type Tile } from '../rules'
import { blockEdge, facts, ladder, seenOf, type Facts } from './ladder'

export type DrillKind = 'puntos' | 'jugables' | 'cobro' | 'siete' | 'doble' | 'salida' | 'libre' | 'pase' | 'quien' | 'certeza' | 'siguiente' | 'companero' | 'tranque' | 'ultima'
export interface Drill {
  kind: DrillKind
  q: string
  /** Mesa completa; se juega sobre ella si no hay opciones. */
  state?: DState
  tiles?: Tile[]
  options?: string[]
  answer?: number
  /** Explicación de una pregunta con opciones. */
  why?: string
  /** Jugadas buenas (todas las que quedan a 4 puntos o menos de la mejor). */
  good?: DMove[]
  explain?: (m: DMove) => string
}
type Rnd = () => number
const WHO = ['tú', 'el rival derecho', 'tu compañero', 'el rival izquierdo']
const name = (t: Tile) => t.join('·')
const cap = (s: string) => s[0].toUpperCase() + s.slice(1)
const int = (rnd: Rnd, n: number) => Math.floor(rnd() * n)
const pick = <T,>(rnd: Rnd, xs: T[]) => xs[int(rnd, xs.length)]
const mix = <T,>(rnd: Rnd, xs: T[]) => xs.map((x) => [rnd(), x] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1])
const list = (xs: (string | number)[]) => (xs.length < 2 ? String(xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`)

/** Posición real de una mano jugada por máquinas, en tu turno y que cumpla la condición. */
function position(rnd: Rnd, ok: (s: DState) => boolean, tries = 4000): DState | null {
  for (let k = 0; k < tries; ) {
    let s = newHand(dealHands(rnd), int(rnd, 4) as Seat)
    const found: DState[] = []
    while (!s.over) {
      if (s.turn === 0) { k++; if (ok(s)) found.push(s) }
      s = apply(s, simple(s, rnd))
    }
    if (found.length) return pick(rnd, found)
  }
  return null
}
/** Opciones numéricas alrededor de la correcta, ordenadas. */
function numbers(rnd: Rnd, right: number, step: number, min: number, max = Infinity) {
  const set = new Set([right])
  while (set.size < 4) { const v = right + (int(rnd, 7) - 3) * step; if (v >= min && v <= max) set.add(v) }
  const xs = [...set].sort((a, b) => a - b)
  return { options: xs.map(String), answer: xs.indexOf(right) }
}
const choice = (rnd: Rnd, right: string, wrong: string[]) => { const options = mix(rnd, [right, ...wrong]); return { options, answer: options.indexOf(right) } }
const hidden = (s: DState) => ALL.filter((t) => ![...s.line, ...s.hands[0]].some((x) => same(x, t)))

/** Razones de una jugada, en palabras de COMPA. */
export function reasons(s: DState, f: Facts): string {
  const out: string[] = []
  const e = ends(f.after)!
  if (f.after.over?.how === 'domino') return 'dominas la mano.'
  if (f.block !== null) return `tranca la mano con ${Math.abs(Math.round(f.block))} puntos estimados ${f.block > 0 ? 'a favor' : 'en contra'}.`
  out.push(e[0] === e[1] ? `deja ${e[0]} en los dos extremos` : `deja ${e[0]} y ${e[1]}`)
  if (f.nextLacks.length) out.push(f.nextLacks.length === new Set(e).size ? 'el que sigue pasa seguro' : `al que sigue le falta el ${f.nextLacks[0]}`)
  if (f.double) out.push(f.seen >= 5 ? `suelta un doble en peligro (${f.seen} de 7 vistas)` : 'suelta un doble')
  out.push(f.exits ? `te quedan ${f.exits} ${f.exits === 1 ? 'ficha' : 'fichas'} para entrar` : 'te quedas sin salida')
  if (f.partnerDry) out.push('tu compañero pasa')
  return `${list(out)}.`
}

/** Pregunta de «mejor jugada»: solo se acepta si la simulación separa con claridad lo bueno de lo malo. */
function play(kind: DrillKind, q: string, rnd: Rnd, ok: (s: DState, f: Facts[]) => boolean, want?: (best: Facts) => boolean): Drill | null {
  for (let k = 0; k < 25; k++) {
    const s = position(rnd, (x) => { const l = legal(x); return l.length > 1 && ok(x, ladder(x)) })
    if (!s) return null
    const first = rate(s, 40, rnd)
    if (first[0].value - first[first.length - 1].value < 10) continue
    const r = rate(s, 160, rnd)
    const good = r.filter((x) => r[0].value - x.value <= 4)
    if (good.length === r.length || r[0].value - r[r.length - 1].value < 10) continue
    if (want && !want(facts(s, r[0].move!))) continue
    return {
      kind, q, state: s, good: good.map((x) => x.move),
      explain: (m) => {
        const mine = r.find((x) => sameMove(x.move, m))!
        const top = r[0]
        const a = `${name(top.move!.tile)}: ${reasons(s, facts(s, top.move!))}`
        if (sameMove(mine.move, top.move)) return a
        const gap = Math.round(top.value - mine.value)
        return `${a} Tu ${name(m!.tile)} ${reasons(s, facts(s, m!))} ${gap <= 4 ? 'Rinden casi igual.' : `Rinde unos ${gap} puntos menos.`}`
      },
    }
  }
  return null
}

const MAKE: Record<DrillKind, (rnd: Rnd) => Drill | null> = {
  puntos: (rnd) => {
    const tiles = mix(rnd, ALL).slice(0, 3 + int(rnd, 5))
    const n = pips(tiles)
    return { kind: 'puntos', q: '¿Cuántos puntos suman estas fichas?', tiles, ...numbers(rnd, n, pick(rnd, [1, 2, 3]), 0), why: `${tiles.map((t) => t[0] + t[1]).join(' + ')} = ${n}.` }
  },
  jugables: (rnd) => {
    const s = position(rnd, (x) => x.line.length > 0 && x.hands[0].length >= 3)
    if (!s) return null
    const e = ends(s)!
    const can = s.hands[0].filter((t) => t.includes(e[0]) || t.includes(e[1]))
    return { kind: 'jugables', q: '¿Cuántas de tus fichas puedes jugar ahora?', state: s, ...numbers(rnd, can.length, 1, 0, s.hands[0].length + 2), why: `Extremos ${e[0]} y ${e[1]}. ${can.length ? `Sirven ${list(can.map(name))}.` : 'Ninguna lleva esos números: debes pasar.'}` }
  },
  cobro: (rnd) => {
    const mine = int(rnd, 4)
    const d = mix(rnd, ALL)
    const sizes = [0, 1, 2, 3].map((k) => (k === mine ? 0 : 1 + int(rnd, 3)))
    const hands = sizes.map((n) => d.splice(0, n))
    const capicua = rnd() < 0.35
    const base = hands.reduce((x, h) => x + pips(h), 0)
    const n = base + (capicua ? 25 : 0)
    return {
      kind: 'cobro', q: `${cap(WHO[mine])} ${mine === 0 ? 'dominas' : 'domina'}${capicua ? ' con capicúa' : ''}. En las otras tres manos quedan estas fichas. ¿Cuánto cobra la pareja ganadora?`, tiles: hands.flat(),
      ...choice(rnd, String(n), [...new Set([capicua ? base : base + 25, n + 3, Math.max(1, n - 4), n + 7].filter((x) => x !== n))].slice(0, 3).map(String)),
      why: `Suman ${base}${capicua ? `, más 25 de capicúa: ${n}` : ''}. Cuentan también las fichas del compañero de quien dominó.`,
    }
  },
  siete: (rnd) => {
    const s = position(rnd, (x) => x.line.length >= 4)
    if (!s) return null
    const n = pick(rnd, ends(s)!)
    const table = s.line.filter((t) => t.includes(n)).length
    const hand = s.hands[0].filter((t) => t.includes(n)).length
    const left = 7 - table - hand
    return { kind: 'siete', q: `¿Cuántas fichas con ${n} tienen escondidas los otros tres?`, state: s, ...numbers(rnd, left, 1, 0, 7), why: `7 − ${table} en la mesa − ${hand} en tu mano = ${left}.` }
  },
  doble: (rnd) => {
    const risk = (s: DState) => s.hands[0].filter((t) => t[0] === t[1]).map((t) => ({ t, left: 7 - seenOf(s, 0, t[0]) })).sort((a, b) => a.left - b.left)
    const s = position(rnd, (x) => { const r = risk(x); return x.line.length >= 3 && r.length >= 2 && r[1].left - r[0].left >= 2 })
    if (!s) return null
    const r = risk(s)
    return { kind: 'doble', q: '¿Qué doble corre más peligro de quedarse en tu mano?', state: s, ...choice(rnd, name(r[0].t), r.slice(1).map((x) => name(x.t))), why: `${r.map((x) => `Del ${x.t[0]} ${x.left === 1 ? 'queda 1 escondida' : `quedan ${x.left} escondidas`}`).join('. ')}. Cuantas menos queden, menos veces se abrirá ese número.` }
  },
  salida: (rnd) => {
    for (let k = 0; k < 40; k++) {
      const d = play('salida', 'Te toca salir. ¿Con qué ficha abres?', rnd, (s) => !s.line.length)
      if (d) return d
    }
    return null
  },
  libre: (rnd) => play('libre', 'Haz las cinco miradas y elige tu jugada.', rnd, (s) => s.line.length >= 3),
  pase: (rnd) => {
    const s = position(rnd, (x) => x.log.slice(-3).some((l) => !l.move && l.ends && l.ends[0] !== l.ends[1]))
    if (!s) return null
    const l = [...s.log].reverse().find((x) => !x.move && x.seat !== 0 && x.ends![0] !== x.ends![1])
    if (!l) return null
    const e = l.ends!
    const lacks = s.lacks[l.seat]
    const no = hidden(s).filter((t) => e.some((n) => t.includes(n)))
    const may = hidden(s).filter((t) => !lacks[t[0]] && !lacks[t[1]])
    if (!no.length || may.length < 3) return null
    const right = pick(rnd, no)
    return { kind: 'pase', q: `${cap(WHO[l.seat])} pasó con ${e[0]} y ${e[1]} en los extremos. ¿Cuál de estas fichas es seguro que no tiene?`, ...choice(rnd, name(right), mix(rnd, may).slice(0, 3).map(name)), why: `Pasar con ${e[0]} y ${e[1]} descarta toda ficha que lleve uno de esos números. ${name(right)} lleva el ${e.find((n) => right.includes(n))}.` }
  },
  quien: (rnd) => {
    const only = (s: DState) => hidden(s).filter((t) => [1, 2, 3].filter((k) => !s.lacks[k][t[0]] && !s.lacks[k][t[1]]).length === 1)
    const s = position(rnd, (x) => only(x).length > 0)
    if (!s) return null
    const t = pick(rnd, only(s))
    const who = [1, 2, 3].find((k) => !s.lacks[k][t[0]] && !s.lacks[k][t[1]])!
    const out = [1, 2, 3].filter((k) => k !== who)
    return { kind: 'quien', q: `Usa las etiquetas «sin…» de cada jugador. La ficha ${name(t)} no ha salido y tú no la tienes. ¿Quién la tiene?`, state: s, options: [1, 2, 3].map((k) => cap(WHO[k])), answer: who - 1, why: `${out.map((k) => `${cap(WHO[k])} no tiene ${t.find((n) => s.lacks[k][n])}`).join('. ')}. Solo queda ${WHO[who]}.` }
  },
  certeza: (rnd) => {
    const [a, b, c] = mix(rnd, [0, 1, 2, 3, 4, 5, 6])
    const who = WHO[1 + int(rnd, 3)]
    const items: [string, number, string][] = [
      [`${cap(who)} pasó con ${a} y ${b} en los extremos. Conclusión: no tiene ninguna ficha con ${a}.`, 0, 'Si tuviera una, habría tenido que jugarla.'],
      [`${cap(who)} tapó un ${a} y dejó un ${b}. Conclusión: tiene más fichas con ${b}.`, 1, 'Pudo ser su única jugada. Sube un poco la probabilidad, nada más.'],
      [`En la mesa hay cinco fichas con ${a} y tú tienes las otras dos. Conclusión: nadie más puede jugar por el ${a}.`, 0, 'Cinco y dos son siete: ya no queda ninguna escondida.'],
      [`${cap(who)} no ha tapado el ${a} en dos turnos, jugando por el otro lado. Conclusión: no tiene ${a}.`, 1, 'Puede estar guardándolo. Solo un pase lo demostraría.'],
      [`${cap(who)} pasó con ${a} y ${b}. Conclusión: tiene muchas fichas con ${c}.`, 1, 'Sus fichas se concentran en los otros números, así que es algo más probable. Pero no sabes en cuáles.'],
      [`Falta ${a}·${b}. Dos de los otros jugadores pasaron con ${a} en un extremo. Conclusión: la tiene el tercero.`, 0, 'Tú no la tienes, dos no pueden tenerla: solo queda uno.'],
      [`${cap(who)} salió con el doble ${a}. Conclusión: tiene otras fichas con ${a}.`, 1, 'Es buena costumbre salir con un doble acompañado, pero no obligatoria.'],
      [`${cap(who)} jugó por el ${a}. Conclusión: ya no le quedan fichas con ${a}.`, 2, 'Jugar una no dice que se acabaron. Esa conclusión no tiene apoyo.'],
      [`${cap(who)} pasó con ${a} y ${b} hace cuatro turnos. Conclusión: ahora quizá ya tiene un ${a}.`, 2, 'Nadie roba fichas: lo que le faltaba le seguirá faltando toda la mano.'],
      [`Los extremos son ${a} y ${a}, y alguien pasa. Conclusión: tampoco tiene ${b}.`, 2, `Con dos extremos iguales, el pase solo habla del ${a}.`],
    ]
    const [q, answer, why] = pick(rnd, items)
    return { kind: 'certeza', q, options: ['Es seguro', 'Es una pista', 'No se sostiene'], answer, why }
  },
  siguiente: (rnd) => play('siguiente', 'El rival derecho juega después de ti. Mira qué le falta y elige.', rnd, (s, l) => s.lacks[1].some(Boolean) && l.some((f) => f.rung <= 3 && f.nextLacks.length > 0) && l.some((f) => !f.nextLacks.length), (b) => b.nextLacks.length > 0),
  companero: (rnd) => play('companero', 'Tu compañero ya pasó antes. ¿Qué juegas pensando en los dos?', rnd, (s, l) => s.lacks[2].some(Boolean) && l.some((f) => f.partnerDry) && l.some((f) => !f.partnerDry)),
  tranque: (rnd) => {
    const cut = (s: DState) => legal(s).find((m) => m && apply(s, m).over?.how === 'tranque')
    const wantYes = rnd() < 0.5
    const edge = (s: DState) => { const m = cut(s); return m ? blockEdge(apply(s, m), 0) : null }
    const s = position(rnd, (x) => { const v = edge(x); return legal(x).length > 1 && v !== null && (wantYes ? v > 13 : v < 3) }, 20000)
    if (!s) return null
    const m = cut(s)!
    const after = apply(s, m)
    const n = after.hands.map((h) => h.length)
    const v = Math.round(edge(s)!)
    const mine = pips(after.hands[0])
    return {
      kind: 'tranque', q: `Con ${name(m!.tile)} puedes trancar. ¿Lo haces?`, state: s, options: ['Sí, tranco', 'No, sigo jugando'], answer: wantYes ? 0 : 1,
      why: `Te quedan ${mine} puntos. Tu compañero, ${n[2]} × 6 = ${n[2] * 6}: nosotros ${mine + n[2] * 6}. Rivales, ${n[1] + n[3]} × 6 = ${(n[1] + n[3]) * 6}. Afinando con las fichas que ya salieron, ${v >= 0 ? `ventaja de ${v}` : `desventaja de ${-v}`}. El corte para trancar es 10.`,
    }
  },
  ultima: (rnd) => play('ultima', 'Te quedan pocas fichas. Planea el orden hasta la última y juega la primera.', rnd, (s) => s.hands[0].length <= 3 && s.hands[0].length >= 2),
}

export function makeDrill(kind: DrillKind, rnd: Rnd = Math.random): Drill {
  for (let k = 0; k < 30; k++) {
    const d = MAKE[kind](rnd)
    if (d) return d
  }
  return MAKE.siete(rnd)!
}

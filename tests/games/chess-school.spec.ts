import { Chess } from 'chess.js'
import { describe, expect, it, vi } from 'vitest'
import { split } from '@/modules/games/chess/adapter'
import { kpkLegal, kpkWins, mates, sqIndex } from '@/modules/games/chess/school/logic'

vi.mock('@/modules/games/chess/school/Figure.vue', () => ({ default: {} }))
const { BANK } = await import('@/modules/games/chess/school/index')
const kpk = (w: string, b: string, p: string, t: 'w' | 'b') => kpkWins(sqIndex(w), sqIndex(b), sqIndex(p), t)

describe('banco de ejercicios de ajedrez', () => {
  it('toda jugada del banco es legal y las variantes se pueden seguir', () => {
    expect(BANK.length).toBeGreaterThan(500)
    expect(new Set(BANK.map((p) => p.f + (p.m ?? ''))).size).toBe(BANK.length)
    for (const p of BANK) {
      for (const g of p.g ?? []) expect(() => new Chess(p.f).move(split(g)), `${p.f} ${g}`).not.toThrow()
      const c = new Chess(p.f)
      if (p.m) c.move(split(p.m))
      for (const m of p.r ?? []) expect(() => c.move(split(m)), `${p.f} ${p.m} ${p.r}`).not.toThrow()
    }
  })
  it('los mates en una son todos los que hay; los de dos son forzados y su primera jugada es la única', () => {
    for (const p of BANK.filter((x) => x.t === 'mate1')) expect(mates(new Chess(p.f)).length, p.f).toBeGreaterThan(0)
    for (const p of BANK.filter((x) => x.t === 'mate2')) {
      const c = new Chess(p.f)
      expect(mates(c), p.f).toHaveLength(0)
      const works = c.moves().filter((m) => {
        c.move(m)
        const replies = c.moves()
        const ok = replies.length > 0 && replies.every((r) => { c.move(r); const n = mates(c).length; c.undo(); return n > 0 })
        const lan = c.history({ verbose: true }).at(-1)!.lan
        c.undo()
        return ok && !p.g!.includes(lan)
      })
      expect(works, `${p.f}: hay otra solución`).toHaveLength(0)
      for (const g of p.g!) { const d = new Chess(p.f); d.move(split(g)); for (const r of d.moves()) { d.move(r); expect(mates(d).length, `${p.f} ${g} ${r}`).toBeGreaterThan(0); d.undo() } }
    }
  }, 60000)
})

describe('lo que dicen las lecciones', () => {
  it('mate, ahogado y patrones', () => {
    expect(new Chess('R5k1/5ppp/8/8/8/8/8/4K3 b - - 0 1').isCheckmate()).toBe(true)
    expect(new Chess('k7/2Q5/8/8/8/8/8/4K3 b - - 0 1').isStalemate()).toBe(true)
    for (const [f, m] of [['6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1', 'a1a8'], ['6k1/5ppp/8/8/8/8/1B4Q1/4K3 w - - 0 1', 'g2g7'], ['r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 3 3', 'h5f7']]) { const c = new Chess(f); c.move(split(m)); expect(c.isCheckmate(), f).toBe(true) }
  })
  it('rey y peón contra rey: total conocido y casos de las lecciones', () => {
    expect([kpk('e3', 'e5', 'e2', 'b'), kpk('e3', 'e5', 'e2', 'w'), kpk('h1', 'h4', 'a4', 'w'), kpk('b6', 'a8', 'a5', 'w')]).toEqual([true, false, true, false])
    let n = 0
    for (let p = 8; p < 56; p++) if ((p & 7) < 4) for (let a = 0; a < 64; a++) for (let b = 0; b < 64; b++) for (const s of ['w', 'b'] as const) if (kpkLegal(a, b, p, s) && kpkWins(a, b, p, s)) n++
    expect(n).toBe(111282)
  })
})

import { describe, expect, it } from 'vitest'
import type { Beat } from '@/content/schema'
import { adultBooks } from '@/content/adult'
import { choose, nameFor, remaining, rushMs } from '@/modules/immersion/scene'

const demo: Beat[] = ['a', 'b', { rush: ['ya'] }, { options: [{ label: 'x', beats: ['1', '2'] }, { label: 'y', beats: ['3'] }] }, 'fin']

describe('escenas a oscuras', () => {
  it('cambia las palabras según con quién se imagina', () => {
    expect(nameFor('{Él|Ella} está muy quiet{o|a}', 'él')).toBe('Él está muy quieto')
    expect(nameFor('{Él|Ella} está muy quiet{o|a}', 'ella')).toBe('Ella está muy quieta')
  })
  it('lo elegido va antes que el resto', () => {
    expect(choose(['fin'], { beats: ['3'] })).toEqual(['3', 'fin'])
    expect(remaining(demo)).toBe(6)
  })
  it('el tramo final se acelera sin pasar de cuatro palabras por segundo', () => {
    const ms = Array.from({ length: 8 }, (_, i) => rushMs(i, 8))
    expect(ms).toEqual([...ms].sort((a, b) => b - a))
    expect(Math.min(...ms)).toBeGreaterThan(250)
  })
  it('cada escena a oscuras se decide sin escribir ni esperar, y termina dos veces', () => {
    const dark = adultBooks.flatMap((b) => b.chapters.filter((c) => c.immersion).map((c) => ({ at: `${b.slug} ${c.number}`, beats: c.immersion! })))
    expect(dark.length).toBeGreaterThanOrEqual(20)
    const has = (beats: Beat[], k: string) => beats.filter((x) => typeof x === 'object' && k in x).length
    for (const { at, beats } of dark) {
      expect(has(beats, 'options'), at).toBeGreaterThanOrEqual(4)
      expect(has(beats, 'wait') + has(beats, 'fill'), at).toBe(0)
      expect(has(beats, 'rush'), at).toBe(2)
      expect(typeof beats.at(-1), at).toBe('string')
    }
  })
})

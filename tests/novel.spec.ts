import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import japones from '@/content/idiomas/japones.json'
import type { Course } from '@/modules/languages/course'
import { chaptersOf, furigana, helpAlong, learnedWords, NO_MARKS, parseNovel, pending, romanOf, seenIn, validateNovel, type Novel } from '@/modules/languages/novel'

const dir = 'docs/novela/japones'
const open = (f: string) => readFileSync(`${dir}/${f}`, 'utf8')
const novel: Novel = parseNovel(readdirSync(dir).filter((f) => /^m.*\.txt$/.test(f)).sort().map(open), open('palabras.txt'), open('kanji.txt'))
const course = japones as unknown as Course
const sounds = new Map(course.letters.flatMap((d) => d.items.map((x) => [x.t, x.r] as [string, string])))
const all = chaptersOf(novel)
const say = (w: string) => romanOf(novel, w, sounds)

describe('novela', () => {
  it('cada palabra está en el diccionario y cada capítulo tiene su hechizo', () => expect(validateNovel(novel, course)).toEqual([]))
  it('rechaza un texto mal escrito', () => {
    expect(() => parseNovel(['@ m1 | x\n# 1 | a | b\n## c\n> Yuki | はい。'], '', '')).toThrow()
    expect(validateNovel(parseNovel(['@ m1 | x\n# 1 | a | b\n## c\n! ほし。 | Estrella. | Brilla.'], '', ''), course).join()).toContain('falta ほし')
  })
  it('pronuncia bien', () => {
    expect([say('こんにちは'), say('は'), say('ちょっと'), say('三人'), say('いって')]).toEqual(['konnichiwa', 'wa', 'chotto', 'sannin', 'itte'])
    for (const w of novel.words.keys()) expect(say(w), w).toMatch(/^[a-zāūō]+$/)
  })
  it('la traducción se apaga cuando la palabra se ha leído lo suficiente, y nunca en un solo capítulo', () => {
    const one = learnedWords(seenIn(novel, all.slice(0, 1)), NO_MARKS)
    expect(one.size).toBe(0)
    const last = helpAlong(novel, all.slice(0, -1), all[all.length - 1], NO_MARKS)
    expect(pending(novel, 'はい、 ナギ。', last[0].words)).toEqual([])
    expect(pending(novel, 'いって きます。', last[0].words)).toHaveLength(2)
    const first = helpAlong(novel, [], all[0], NO_MARKS)
    expect(pending(novel, 'こんにちは。', first[2].words)).toHaveLength(1)
  })
  it('lo que marcas a mano manda', () => {
    const s = seenIn(novel, all)
    expect(learnedWords(s, { sure: ['いって'], unsure: ['はい'] }).has('いって')).toBe(true)
    expect(learnedWords(s, { sure: [], unsure: ['はい'] }).has('はい')).toBe(false)
  })
  it('esconde la pronunciación de las letras que ya dominas', () => {
    const none = furigana(novel, 'はい', sounds, new Set(), new Set())
    expect(none.map((x) => x.r)).toEqual(['ha', 'i'])
    expect(furigana(novel, 'はい', sounds, new Set(['は']), new Set()).map((x) => x.r)).toEqual(['', 'i'])
    expect(furigana(novel, '三人', sounds, new Set(['さ', 'ん', 'に']), new Set())[0].r).toBe('さんにん')
    expect(furigana(novel, '三人', sounds, new Set(), new Set(['三人']))[0].r).toBe('')
  })
  it('la mitad de las palabras del mundo termina siendo tuya', () => {
    const s = seenIn(novel, all)
    const real = [...s.words.keys()].filter((w) => !novel.words.get(w)?.es.includes('(nombre'))
    const mine = learnedWords(s, NO_MARKS)
    const left = real.filter((w) => !mine.has(w))
    expect(left.length, left.join(' ')).toBeLessThan(real.length * 0.6)
  })
})

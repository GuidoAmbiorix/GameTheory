import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import japones from '@/content/idiomas/japones.json'
import indice from '@/content/novela/japones/indice.json'
import lemas from '@/content/novela/japones/lemas.json'
import { indexOf } from '../tools/novela'
import type { Course } from '@/modules/languages/course'
import { chaptersOf, furigana, grade, helpAlong, learnedWords, LEVELS, NO_MARKS, parseNovel, pending, romanOf, seenIn, validateNovel, type Novel } from '@/modules/languages/novel'

const dir = 'docs/novela/japones'
const open = (re: RegExp) => readdirSync(dir).filter((f) => re.test(f)).sort((a, b) => Number(a.match(/\d+/)![0]) - Number(b.match(/\d+/)![0])).map((f) => readFileSync(`${dir}/${f}`, 'utf8'))
const novel: Novel = parseNovel(open(/^\d+\.txt$/), open(/^palabras-/), lemas)
const course = japones as unknown as Course
const sounds = new Map(course.letters.flatMap((d) => d.items.map((x) => [x.t, x.r] as [string, string])))
const all = chaptersOf(novel)
const world1 = all.filter((c) => c.novel <= 10)
const say = (w: string) => romanOf(novel, w, sounds)

describe('novela', () => {
  it('cada palabra está en el diccionario y cada capítulo tiene su hechizo', () => expect(validateNovel(novel, indice.kanji, course)).toEqual([]))
  it('rechaza un texto mal escrito', () => {
    expect(() => parseNovel(['@ m1 | x\n# 1 | a | b\n## c\n> Yuki | はい。'], [])).toThrow()
    expect(validateNovel(parseNovel(['@ m1 | x\n# 1 | a | b\n## c\n! ほし。 | Estrella. | Brilla.'], []), [], course).join()).toContain('falta ほし')
  })
  it('el índice está al día', () => expect(indexOf('japones')).toEqual(indice))
  it('pronuncia bien', () => {
    expect([say('こんにちは'), say('は'), say('ちょっと'), say('三人'), say('いって')]).toEqual(['konnichiwa', 'wa', 'chotto', 'sannin', 'itte'])
    for (const w of novel.words.keys()) expect(say(w), w).toMatch(/^[a-zāūō]+$/)
  })
  it('la traducción se apaga cuando la palabra se ha leído lo suficiente, y nunca en un solo capítulo', () => {
    const one = learnedWords(seenIn(novel, all.slice(0, 1)), NO_MARKS)
    expect(one.size).toBe(0)
    const last = helpAlong(novel, world1.slice(0, -1), world1[world1.length - 1], NO_MARKS)
    expect(pending(novel, 'はい、 ナギ。', last[0].words)).toEqual([])
    expect(pending(novel, 'いって きます。', last[0].words)).toHaveLength(2)
    const first = helpAlong(novel, [], all[0], NO_MARKS)
    expect(pending(novel, 'こんにちは。', first[2].words)).toHaveLength(1)
  })
  it('la prueba de nivel pide la nota total y el mínimo de cada parte', () => {
    const b = parseNovel(['@ m1 | x\n# 1 | a | b\n## c\n? はい | Sí | はい / *ほし / ゆき\n? はい | Sí | *はい / ほし / ゆき\n& Yuki | はい。 | Sí.\n? はい | Sí | はい / ほし / *ゆき'], []).books[0].chapters[0].blocks
    const g = (...a: number[]) => grade(b, new Map(a.map((x, i) => [i < 2 ? i : 3, x])), LEVELS[0])
    expect(g(1, 0, 2)).toMatchObject({ parts: [{ right: 2, total: 2 }, { right: 1, total: 1 }], done: true, passed: true })
    expect(g(1, 0, 0).passed).toBe(false)
    expect(grade(b, new Map(), LEVELS[2]).done).toBe(false)
    expect(() => parseNovel(['@ m1 | x\n# 1 | a | b\n## c\n? はい | Sí | はい / ほし / ゆき'], [])).toThrow()
  })
  it('las formas de un verbo cuentan juntas', () => {
    const s = { words: new Map([['食べました', { times: 2, chapters: 2, last: 'b' }], ['食べて', { times: 1, chapters: 1, last: 'b' }]]), bases: new Map([['食べる', { times: 8, chapters: 3, last: 'b' }]]), letters: new Map(), of: { 食べました: '食べる', 食べて: '食べる' } }
    expect([...learnedWords(s, NO_MARKS)]).toEqual(['食べました'])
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
    expect(left.length, left.join(' ')).toBeLessThan(real.length * 0.65)
  })
})

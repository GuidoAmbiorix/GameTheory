import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import japones from '@/content/idiomas/japones.json'
import { joinComics, lookup, parseComic, rubies, seenBefore, tokens, validateComic } from '@/modules/languages/comic'
import type { Course } from '@/modules/languages/course'

const course = japones as unknown as Course
const files = readdirSync('docs/manga').filter((f) => f.endsWith('.txt'))
const [comic] = joinComics(files.map((f) => parseComic(readFileSync(`docs/manga/${f}`, 'utf8'))))

describe('manhwa', () => {
  it('solo usa letras ya enseñadas, repite lo nuevo y explica cada palabra', () => expect(validateComic(comic, course)).toEqual([]))
  it('detecta una letra que aún no toca', () => {
    const bad = parseComic(readFileSync('docs/manga/capitulos.txt', 'utf8').replace('いし！ これ！', 'いし！ ねこ！'))
    expect(validateComic(bad, course).join()).toContain('usa ね')
  })
  it('parte el texto sin perder nada y explica las partículas', () => {
    const t = 'せんせい、あれは なに？'
    expect(tokens(t).map((x) => x.t).join('')).toBe(t)
    const words = comic.chapters.flatMap((c) => c.words)
    expect(lookup('なまえは', words).map((w) => w.t)).toEqual(['なまえ', 'は'])
    const sounds = new Map(course.letters.flatMap((d) => d.items.map((x) => [x.t, x.r] as [string, string])))
    const say = (t: string, w = words) => rubies(t, sounds, w).map((x) => x.r).join('-')
    expect(say('あれは')).toBe('a-re-wa')
    expect(say('はは', [{ t: 'はは', r: 'haha', es: 'madre' }])).toBe('ha-ha')
    expect(say('まって')).toBe('ma-t-te')
    expect(say('は')).toBe('wa')
    expect(say('きょう')).toBe('kyo-u')
    expect(say('町は', [{ t: '町', r: 'machi', es: 'ciudad' }, { t: 'は', r: 'wa', es: 'tema' }])).toBe('machi-wa')
  })
  it('avisa si pide leer una palabra antes de trazar sus letras', () => {
    const bad = parseComic(readFileSync('docs/manga/capitulos.txt', 'utf8').replaceAll('\r\n', '\n').replace('T | こい\n', '').replace('T | た\n', 'T | たこい\n'))
    expect(validateComic(bad, course).join()).toContain('antes de trazar')
  })
  it('cuenta las veces que ya salió cada palabra', () => {
    const seen = seenBefore(comic.chapters[0].panels)
    expect(seen[0].size).toBe(0)
    expect(seen[seen.length - 1].get('こい')).toBeGreaterThanOrEqual(3)
  })
  it('los capítulos van seguidos y cada uno tiene su arco', () => {
    expect(comic.chapters.map((c) => c.n)).toEqual(comic.chapters.map((_, i) => i + 1))
    expect(comic.chapters.every((c) => c.arc)).toBe(true)
  })
})

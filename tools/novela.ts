// Comprueba la novela y rehace su índice: npx tsx tools/novela.ts [número de novela, para ver solo lo suyo]
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { chaptersOf, HAN, isName, learnedWords, NO_MARKS, parseNovel, rowsOf, seenIn, validateNovel, type NovelIndex } from '../src/modules/languages/novel'

const list = (course: string, re: RegExp) => readdirSync(`docs/novela/${course}`).filter((f) => re.test(f)).map((f) => ({ n: Number(f.match(/\d+/)![0]), text: readFileSync(`docs/novela/${course}/${f}`, 'utf8') })).sort((a, b) => a.n - b.n)
/** Al mirar una sola novela, las que otros tienen a medias no estorban. */
const fits = (text: string) => { try { return !!parseNovel([text], []) } catch { return false } }
const open = (course: string, only = 0) => parseNovel(list(course, /^\d+\.txt$/).filter((f) => !only || f.n === only || fits(f.text)).map((f) => f.text), list(course, /^palabras-/).map((f) => f.text), JSON.parse(readFileSync(`src/content/novela/${course}/lemas.json`, 'utf8')))
export function indexOf(course: string, only = 0): NovelIndex {
  const seen = new Set<string>()
  return {
    books: open(course, only).books.map((b) => ({ n: b.n, title: b.title, scene: b.scene, world: b.world, chapters: b.chapters.map((c) => ({ id: c.id, title: c.title, novel: c.novel })) })),
    kanji: list(course, /^kanji-/).flatMap((f) => rowsOf(f.text).map(([t, es]) => ({ t, es, novel: f.n }))).filter((k) => !seen.has(k.t) && seen.add(k.t)),
  }
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const course = 'japones'
  const only = Number(process.argv[2]) || 0
  const index = indexOf(course, only)
  const novel = open(course, only)
  const letters = JSON.parse(readFileSync(`src/content/idiomas/${course}.json`, 'utf8'))
  const mine = (only ? list(course, new RegExp(`^palabras-0*${only}\\.`)) : []).flatMap((f) => rowsOf(f.text).map((r) => r[0]))
  const before = new Set(list(course, /^palabras-/).filter((f) => f.n < only).flatMap((f) => rowsOf(f.text).map((r) => r[0])))
  const text = chaptersOf(novel).filter((c) => c.novel === only)
  const kanji = new Set(text.flatMap((c) => c.blocks).flatMap((b) => ('es' in b ? [...b.t] : [])).filter((k) => HAN.test(k)))
  let issues = validateNovel(novel, index.kanji, letters)
  if (only) {
    issues = [...new Set(issues.filter((x) => x.includes(`novela-${only}-`) || mine.some((w) => x.startsWith(`${w} `) || x.startsWith(`${w}:`)) || [...kanji].some((k) => x === `falta ${k} en kanji.txt`)))]
    const seen = seenIn(novel, chaptersOf(novel).filter((c) => c.novel <= only))
    const known = learnedWords(seen, NO_MARKS)
    const poor = mine.filter((w) => (seen.words.get(w)?.times ?? 0) < 3 && !isName(novel.words.get(w)))
    console.log(`novela ${only}: ${text.length} capítulos, ${mine.filter((w) => !before.has(w)).length} palabras nuevas, ${text.flatMap((c) => c.blocks).filter((b) => 'es' in b).length} frases, ${mine.filter((w) => known.has(w)).length} aprendidas al acabar; con menos de 3 lecturas: ${poor.join(' ')}`)
  } else {
    mkdirSync(`src/content/novela/${course}`, { recursive: true })
    writeFileSync(`src/content/novela/${course}/indice.json`, `${JSON.stringify(index, null, 1)}\n`)
    const all = chaptersOf(novel)
    const known = learnedWords(seenIn(novel, all), NO_MARKS)
    console.log(`${novel.books.length} novelas, ${all.length} capítulos, ${novel.words.size} palabras, ${known.size} aprendidas, ${index.kanji.length} kanji`)
  }
  console.log(issues.length ? issues.slice(0, 150).join('\n') : 'Todo bien')
  process.exit(issues.length ? 1 : 0)
}

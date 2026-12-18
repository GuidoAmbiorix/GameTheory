// Une los capítulos de work/<slug>/chNN.json con los metadatos de tools/books-meta.json → src/content/books/<slug>.json
// y reconstruye src/content/concepts.json con todos los conceptos (base + cada libro), sin repetir slugs.
// Uso: npx tsx tools/merge_book.ts [slug ...]   (sin argumentos: solo reconstruye el glosario)
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import type { Book, Chapter, Concept } from '../src/content/schema'

type Meta = Omit<Book, 'chapters' | 'version'> & { version?: number }
const metas: Record<string, Meta> = JSON.parse(readFileSync('tools/books-meta.json', 'utf8'))

for (const slug of process.argv.slice(2)) {
  const meta = metas[slug]
  if (!meta) throw new Error(`Sin metadatos para ${slug} en tools/books-meta.json`)
  const dir = join('work', slug)
  const files = readdirSync(dir).filter((f) => /^ch\d+\.json$/.test(f)).sort()
  const chapters: Chapter[] = files.map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')))
  chapters.sort((a, b) => a.number - b.number)
  const out = join('src/content/books', `${slug}.json`)
  const prev = existsSync(out) ? (JSON.parse(readFileSync(out, 'utf8')) as Book) : undefined
  const changed = !prev || JSON.stringify(prev.chapters) !== JSON.stringify(chapters) || JSON.stringify({ ...prev, chapters: [], version: 0 }) !== JSON.stringify({ ...meta, slug, chapters: [], version: 0 })
  const version = meta.version ?? (prev ? prev.version + (changed ? 1 : 0) : 1)
  const book: Book = { ...meta, slug, version, chapters }
  writeFileSync(out, JSON.stringify(book, null, 1))
  console.log(`${slug}: ${chapters.length} capítulos (${files.join(', ')}) · versión ${version}`)
}

// Glosario: base primero; luego conceptos de cada libro (el primero gana).
const all = new Map<string, Concept>()
const add = (list: Concept[]) => list.forEach((c) => c?.slug && !all.has(c.slug) && all.set(c.slug, c))
add(JSON.parse(readFileSync('tools/concepts-base.json', 'utf8')))
for (const slug of readdirSync('work')) {
  const d = join('work', slug)
  if (existsSync(join(d, 'concepts.json'))) add(JSON.parse(readFileSync(join(d, 'concepts.json'), 'utf8')))
  try {
    for (const f of readdirSync(d).filter((f) => f.endsWith('.concepts.json')).sort()) add(JSON.parse(readFileSync(join(d, f), 'utf8')))
  } catch {
    /* no es carpeta */
  }
}
// Alias: conceptos repetidos con otro slug se unifican en uno solo, en el glosario y en todos los libros.
const aliases: Record<string, string> = JSON.parse(readFileSync('tools/concept-aliases.json', 'utf8'))
for (const a of Object.keys(aliases)) all.delete(a)
for (const f of readdirSync('src/content/books').filter((f) => f.endsWith('.json'))) {
  const path = join('src/content/books', f)
  const book: Book = JSON.parse(readFileSync(path, 'utf8'))
  let changed = false
  for (const ch of book.chapters) {
    const mapped = [...new Set(ch.keyTerms.map((t) => aliases[t] ?? t))]
    if (mapped.join() !== ch.keyTerms.join()) {
      ch.keyTerms = mapped
      changed = true
    }
  }
  if (changed) {
    book.version += 1
    writeFileSync(path, JSON.stringify(book, null, 1))
    console.log(`alias aplicados en ${book.slug} (versión ${book.version})`)
  }
}
const sorted = [...all.values()].sort((a, b) => a.term.localeCompare(b.term, 'es'))
writeFileSync('src/content/concepts.json', JSON.stringify(sorted, null, 1))
console.log(`glosario: ${sorted.length} conceptos`)

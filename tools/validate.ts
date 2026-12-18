// Valida todo el contenido (glosario, libros y currículo). Sale con código 1 si hay errores.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { validateBook, validateConcepts, validateCurriculum, type Book, type Concept } from '../src/content/schema'

let errors = 0
const report = (where: string, issues: { path: string; message: string }[]) => {
  for (const i of issues.slice(0, 30)) console.log(`✗ ${where} ${i.path}: ${i.message}`)
  if (issues.length > 30) console.log(`  … y ${issues.length - 30} más en ${where}`)
  errors += issues.length
}

const concepts: Concept[] = JSON.parse(readFileSync('src/content/concepts.json', 'utf8'))
report('concepts.json', validateConcepts(concepts))
const slugs = new Set(concepts.map((c) => c.slug))

const books: Book[] = readdirSync('src/content/books')
  .filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(readFileSync(join('src/content/books', f), 'utf8')))
for (const b of books) {
  const issues = validateBook(b, slugs)
  report(`books/${b.slug}.json`, issues)
  if (!issues.length) {
    const ideas = b.chapters.reduce((a, c) => a + c.ideas.length, 0)
    const ex = b.chapters.reduce((a, c) => a + c.exercises.length, 0)
    console.log(`✓ ${b.slug}: ${b.chapters.length} capítulos · ${ideas} ideas · ${ex} ejercicios`)
  }
}
const cur = validateCurriculum(JSON.parse(readFileSync('src/content/curriculum.json', 'utf8')), new Set(books.map((b) => b.slug)))
report('curriculum.json', cur.issues)
if (cur.missingBooks.length) console.log(`· libros en preparación: ${cur.missingBooks.join(', ')}`)
console.log(errors ? `\n${errors} errores` : `\nTodo válido · ${concepts.length} conceptos`)
process.exit(errors ? 1 : 0)

// Valida todo el contenido (glosario, libros y currículo). Sale con código 1 si hay errores.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { validateBook, validateConcepts, validateCurriculum, type Book, type Concept } from '../src/content/schema'

let errors = 0
const report = (where: string, issues: { path: string; message: string }[]) => {
  for (const i of issues.slice(0, 30)) console.log(`✗ ${where} ${i.path}: ${i.message}`)
  if (issues.length > 30) console.log(`  … y ${issues.length - 30} más en ${where}`)
  errors += issues.length
}

// La especialización para adultos vive en su propia carpeta.
const ADULT = 'src/content/sexualidad'
const area = existsSync(`${ADULT}/area.json`) ? JSON.parse(readFileSync(`${ADULT}/area.json`, 'utf8')) : null
const concepts: Concept[] = [...JSON.parse(readFileSync('src/content/concepts.json', 'utf8')), ...(area?.concepts ?? [])]
report('concepts.json', validateConcepts(concepts))
const slugs = new Set(concepts.map((c) => c.slug))

const read = (dir: string): Book[] => readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')))
const books: Book[] = [...read('src/content/books'), ...(area ? read(`${ADULT}/books`) : [])]
for (const b of books) {
  const issues = validateBook(b, slugs)
  report(`books/${b.slug}.json`, issues)
  if (!issues.length) {
    const ideas = b.chapters.reduce((a, c) => a + c.ideas.length, 0)
    const ex = b.chapters.reduce((a, c) => a + c.exercises.length, 0)
    console.log(`✓ ${b.slug}: ${b.chapters.length} capítulos · ${ideas} ideas · ${ex} ejercicios`)
  }
}
const curriculum = JSON.parse(readFileSync('src/content/curriculum.json', 'utf8'))
if (area) curriculum.levels.push(area.level)
const cur = validateCurriculum(curriculum, new Set(books.map((b) => b.slug)))
report('curriculum.json', cur.issues)
if (cur.missingBooks.length) console.log(`· libros en preparación: ${cur.missingBooks.join(', ')}`)
console.log(errors ? `\n${errors} errores` : `\nTodo válido · ${concepts.length} conceptos`)
process.exit(errors ? 1 : 0)

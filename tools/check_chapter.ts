// Valida el JSON de un capítulo producido por un agente, junto con sus conceptos.
// Uso: npx tsx tools/check_chapter.ts work/<slug>/chNN.json
// Espera al lado: work/<slug>/chNN.concepts.json (lista de conceptos usados en keyTerms).
import { readFileSync, existsSync } from 'node:fs'
import { validateBook, validateConcepts, type Concept } from '../src/content/schema'

const file = process.argv[2]
if (!file) {
  console.error('Uso: npx tsx tools/check_chapter.ts work/<slug>/chNN.json')
  process.exit(2)
}
const chapter = JSON.parse(readFileSync(file, 'utf8'))
const conceptsFile = file.replace(/\.json$/, '.concepts.json')
const concepts: Concept[] = existsSync(conceptsFile) ? JSON.parse(readFileSync(conceptsFile, 'utf8')) : []
const issues = [
  ...validateConcepts(concepts).map((i) => ({ ...i, path: `concepts${i.path}` })),
  ...validateBook(
    { slug: 'x', title: 'x', author: 'x', intro: 'x', whyItMatters: 'x', order: 1, version: 1, level: 1, chapters: [chapter] },
    new Set(concepts.map((c) => c.slug)),
  ).map((i) => ({ ...i, path: i.path.replace('chapters[0]', 'chapter') })),
]
if (issues.length) {
  for (const i of issues) console.log(`✗ ${i.path}: ${i.message}`)
  process.exit(1)
}
const words = JSON.stringify(chapter).replace(/<[^>]+>/g, ' ').split(/\s+/).length
console.log(`✓ válido · ${chapter.ideas.length} ideas · ${chapter.exercises.length} ejercicios · ~${words} palabras`)

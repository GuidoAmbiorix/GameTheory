// Migra la guía HTML de The Art of Strategy (fragmentos por capítulo) al formato JSON de la app.
// Uso: npx tsx tools/html_to_json.ts <carpeta-fragmentos>
// Escribe src/content/books/art-of-strategy.json y work/art-of-strategy/concepts.json
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { JSDOM } from 'jsdom'
import type { Book, Chapter, Concept, Diagram, Idea, CaseStudy } from '../src/content/schema'

const dir = process.argv[2]
if (!dir) throw new Error('Falta la carpeta de fragmentos')

const clean = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, ' ').trim()
export const slugify = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\(.*?\)/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

const base: Concept[] = JSON.parse(readFileSync('tools/concepts-base.json', 'utf8'))
const concepts = new Map<string, Concept>(base.map((c) => [c.slug, c]))
const warnings: string[] = []

function diagramOf(el: Element): Diagram | undefined {
  const matrix = el.querySelector('.matrix')
  if (matrix) {
    const cols = [...matrix.querySelectorAll(':scope > .h')].map((h) => clean(h.textContent))
    const rows: string[] = []
    const cells: { text: string; mark?: 'best' | 'trap' }[][] = []
    for (const child of [...matrix.children]) {
      if (child.classList.contains('r')) {
        rows.push(clean(child.textContent))
        cells.push([])
      } else if (child.classList.contains('cell') && cells.length) {
        const mark = child.classList.contains('best') ? 'best' : child.classList.contains('trap') ? 'trap' : undefined
        cells[cells.length - 1].push(mark ? { text: clean(child.textContent), mark } : { text: clean(child.textContent) })
      }
    }
    if (rows.length && cols.length && cells.every((r) => r.length === cols.length)) {
      const note = clean(matrix.parentElement?.querySelector(':scope > .foot, :scope > p.foot')?.textContent)
      return { type: 'matrix', caption: clean(matrix.getAttribute('aria-label')) || undefined, rowLabel: 'Filas', colLabel: 'Columnas', rows, cols, cells, note: note || undefined }
    }
    warnings.push(`matriz irregular omitida: ${clean(matrix.textContent).slice(0, 60)}`)
  }
  const tree = el.querySelector('.tree')
  if (tree) {
    const branches = [...tree.querySelectorAll('.branch')].map((b) => {
      const out = b.querySelector('.out')
      const result = out?.classList.contains('win') ? 'win' : out?.classList.contains('lose') ? 'lose' : 'risk'
      const spans = [...b.children].filter((c) => !c.classList.contains('who') && !c.classList.contains('out'))
      return {
        who: clean(b.querySelector('.who')?.textContent) || 'Opción',
        detail: clean(spans.map((s) => s.textContent).join(' ')) || undefined,
        outcome: clean(out?.textContent) || '—',
        result: result as 'win' | 'lose' | 'risk',
      }
    })
    const note = clean(tree.querySelector(':scope > .foot')?.textContent)
    if (branches.length) return { type: 'tree', caption: clean(tree.getAttribute('aria-label')) || undefined, root: clean(tree.querySelector('.root')?.textContent) || 'Inicio', branches, note: note || undefined }
  }
  const bars = el.querySelector('.bars')
  if (bars) {
    const list = [...bars.querySelectorAll('.bar')].map((b) => {
      const fill = b.querySelector('.fill') as HTMLElement | null
      const pct = Math.max(0, Math.min(100, parseFloat(fill?.getAttribute('style')?.match(/width:\s*([\d.]+)%/)?.[1] ?? '0')))
      const bg = fill?.getAttribute('style')?.match(/var\(--(red|teal|gold|violet)\)/)?.[1] as 'red' | 'teal' | 'gold' | 'violet' | undefined
      return { label: clean(b.children[0]?.textContent), value: clean(b.querySelector('.v')?.textContent) || `${pct}%`, pct, color: bg }
    })
    if (list.length) return { type: 'bars', caption: clean(bars.getAttribute('aria-label')) || undefined, bars: list }
  }
  const table = el.querySelector('.tablebox table, table')
  if (table) {
    const headers = [...table.querySelectorAll('thead th')].map((t) => clean(t.textContent))
    const rows = [...table.querySelectorAll('tbody tr')].map((tr) => [...tr.querySelectorAll('td,th')].map((td) => clean(td.textContent)))
    if (headers.length && rows.every((r) => r.length === headers.length)) return { type: 'table', headers, rows }
    warnings.push(`tabla irregular omitida: ${headers.join('|')}`)
  }
  return undefined
}

function ideaOf(tale: Element, ch: number): Idea {
  const title = clean(tale.querySelector('h3')?.textContent)
  const story = clean([...tale.querySelectorAll(':scope > p.story, :scope > .story')].map((p) => p.textContent).join(' '))
  const simple = clean(tale.querySelector('.simple')?.textContent).replace(/^En palabras simples:\s*/i, '')
  const lessonEl = tale.querySelector('.lesson')
  const lesson = clean(lessonEl?.textContent).replace(/^(Lección|Lecciones|Tres lecciones|Por qué ganó|Por qué|Herramienta|Lección sorprendente|Lección del libro|El razonamiento completo, hacia atrás|Tres incertidumbres)\s*/i, '')
  const life = clean(tale.querySelector('.life')?.textContent).replace(/^En tu vida:\s*/i, '')
  const crossRef = clean(tale.querySelector('.chap')?.textContent)
  const idea: Idea = { title, story: story || clean(tale.querySelector('p')?.textContent), simple, lesson, life }
  if (crossRef) idea.crossRef = crossRef
  const d = diagramOf(tale)
  if (d) idea.diagram = d
  for (const k of ['title', 'story', 'simple', 'lesson', 'life'] as const) if (!idea[k]) warnings.push(`cap ${ch} idea "${title}": falta ${k}`)
  if (!idea.simple) idea.simple = idea.lesson
  if (!idea.life) idea.life = idea.lesson
  if (!idea.story) idea.story = idea.simple
  return idea
}

function chapterOf(html: string, n: number): Chapter {
  const doc = new JSDOM(html).window.document
  const root = doc.querySelector(`#cap${n}`) as Element
  const header = root.querySelector('header')!
  const sections = [...root.querySelectorAll(':scope > section')]
  const h2 = (s: Element) => clean(s.querySelector('h2')?.textContent).toLowerCase()

  const simpleSec = sections.find((s) => h2(s).startsWith('en palabras simples'))
  const simple = simpleSec ? [...simpleSec.querySelectorAll('.case > p, p')].map((p) => clean(p.textContent)).filter(Boolean) : []

  const rules = [...root.querySelectorAll('.rule')].map((r) => ({
    label: clean(r.querySelector('.eyebrow')?.textContent) || 'Regla',
    text: clean(r.querySelector('p')?.textContent),
    note: clean(r.querySelector('.foot')?.textContent) || undefined,
  }))

  const ideas = [...root.querySelectorAll('article.tale')].map((t) => ideaOf(t, n))

  const used = new Set([simpleSec])
  let caseStudy: CaseStudy | undefined
  const caseSec = sections.find((s) => /caso de estudio/i.test(clean(s.querySelector('.eyebrow')?.textContent)) || h2(s).includes('caso'))
  if (caseSec && !caseSec.querySelector('article.tale')) {
    used.add(caseSec)
    const box = caseSec.querySelector('.case') ?? caseSec
    const steps = [...box.querySelectorAll('ol li')].map((li) => clean(li.textContent))
    const paras = [...box.querySelectorAll(':scope > p')].filter((p) => !p.classList.contains('life')).map((p) => clean(p.textContent)).filter(Boolean)
    const lesson = clean(box.querySelector('.lesson')?.textContent)
    caseStudy = {
      title: clean(caseSec.querySelector('h2')?.textContent),
      setup: paras[0] ?? '',
      steps,
      solution: lesson || paras.slice(1).join(' ') || steps[steps.length - 1] || paras[0] || '',
      life: clean(box.querySelector('.life')?.textContent).replace(/^En tu vida:\s*/i, '') || undefined,
    }
    const d = diagramOf(box)
    if (d) caseStudy.diagram = d
  }

  const leaderSec = sections.find((s) => h2(s).includes('líder'))
  if (leaderSec) used.add(leaderSec)
  const leaderChecks = leaderSec ? [...leaderSec.querySelectorAll('.check')].map((c) => ({ title: clean(c.querySelector('b')?.textContent), text: clean(c.querySelector('p')?.textContent) })) : []

  const morals = [...root.querySelectorAll('.moral')].map((m) => ({ title: clean(m.querySelector('h3')?.textContent), text: clean(m.querySelector('p')?.textContent) }))

  const keyTerms: string[] = []
  for (const t of root.querySelectorAll('.gloss .term')) {
    const dt = clean(t.querySelector('dt')?.textContent)
    const english = dt.match(/\(([^)]+)\)/)?.[1]
    const term = clean(dt.replace(/\(.*?\)/g, ''))
    const slug = slugify(term)
    if (!slug) continue
    if (!concepts.has(slug)) concepts.set(slug, { slug, term, english, definition: clean(t.querySelector('dd')?.textContent) })
    if (!keyTerms.includes(slug)) keyTerms.push(slug)
  }

  // Secciones extra con contenido propio (checklists, cálculos, epílogos) → ideas adicionales.
  for (const s of sections) {
    if (used.has(s) || s.querySelector('article.tale, .moral, .gloss, .game') || !s.querySelector('h2')) continue
    const title = clean(s.querySelector('h2')?.textContent)
    const checks = [...s.querySelectorAll('.check')].map((c) => `${clean(c.querySelector('b')?.textContent)}: ${clean(c.querySelector('p')?.textContent)}`)
    const paras = [...s.querySelectorAll('p')].filter((p) => !p.classList.contains('life') && !p.classList.contains('foot')).map((p) => clean(p.textContent)).filter(Boolean)
    const story = [...paras, ...checks].join(' ')
    if (!story) continue
    const idea: Idea = {
      title,
      story,
      simple: clean(s.querySelector('.simple')?.textContent).replace(/^En palabras simples:\s*/i, '') || paras[0] || title,
      lesson: clean(s.querySelector('.lesson')?.textContent) || checks[0] || paras[paras.length - 1] || title,
      life: clean(s.querySelector('.life')?.textContent).replace(/^(En tu vida|La idea):\s*/i, '') || paras[paras.length - 1] || title,
    }
    const d = diagramOf(s)
    if (d) idea.diagram = d
    ideas.push(idea)
  }

  return {
    number: n,
    title: clean(header.querySelector('h1')?.textContent),
    lede: clean(header.querySelector('.lede')?.textContent),
    centralIdea: clean(header.querySelector('.big-idea p')?.textContent),
    centralNote: clean(header.querySelector('.big-idea small')?.textContent) || undefined,
    simple,
    rules,
    ideas,
    case: caseStudy,
    leaderChecks,
    morals,
    keyTerms,
    exercises: [],
  }
}

const chapters: Chapter[] = []
for (let n = 1; n <= 14; n++) {
  const f = join(dir, `frag-cap${n}.html`)
  if (!existsSync(f)) throw new Error(`Falta ${f}`)
  chapters.push(chapterOf(readFileSync(f, 'utf8'), n))
}
const book: Book = {
  slug: 'art-of-strategy',
  title: 'The Art of Strategy',
  titleEs: 'El arte de la estrategia',
  author: 'Avinash K. Dixit y Barry J. Nalebuff',
  year: 2008,
  level: 1,
  order: 1,
  version: 1,
  intro:
    'La puerta de entrada a la especialización. Dixit y Nalebuff enseñan a pensar estratégicamente con historias de negocios, política, deportes y vida diaria, sin matemáticas. Cubre las herramientas centrales: razonar hacia atrás, el dilema del prisionero, el equilibrio de Nash, las estrategias mixtas, los compromisos creíbles, la información, las subastas, la negociación, el voto y los incentivos.',
  whyItMatters:
    'Te da la intuición de todos los conceptos que luego verás formalizados en Osborne y Bonanno, y aplicados en Schelling, Axelrod, Voss y los demás. Si entiendes este libro, el resto de la especialización tiene dónde apoyarse.',
  chapters,
}
writeFileSync('src/content/books/art-of-strategy.json', JSON.stringify(book, null, 1))
mkdirSync('work/art-of-strategy', { recursive: true })
writeFileSync('work/art-of-strategy/concepts.json', JSON.stringify([...concepts.values()], null, 1))
console.log(`capítulos: ${chapters.length}, ideas: ${chapters.reduce((a, c) => a + c.ideas.length, 0)}, conceptos: ${concepts.size}`)
console.log(warnings.length ? `avisos (${warnings.length}):\n- ${warnings.slice(0, 40).join('\n- ')}` : 'sin avisos')

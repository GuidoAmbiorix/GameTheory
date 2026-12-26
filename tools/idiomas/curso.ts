// Convierte el texto de un curso (tools/idiomas/<idioma>.txt) en src/content/idiomas/<idioma>.json y lo valida.
//   npx tsx tools/idiomas/curso.ts japones
// Formato: ver tools/idiomas/LEEME.md
import { readFileSync, writeFileSync } from 'node:fs'
import { validateCourse, type Course, type Lesson } from '../../src/modules/languages/course'

const id = process.argv[2]
if (!id) throw new Error('Falta el idioma: npx tsx tools/idiomas/curso.ts japones')
const course = { letters: [], levels: [], secret: { questions: [], items: [] } } as unknown as Course
let lesson: Lesson
const cols = (s: string) => s.split('|').map((x) => x.trim())
const phrase = ([t, r, es]: string[]) => ({ t, r, es })

readFileSync(`tools/idiomas/${id}.txt`, 'utf8').split(/\r?\n/).forEach((line, i) => {
  if (!line.trim()) return
  if (line.startsWith('@intro ')) return void (course.intro = line.slice(7))
  const c = cols(line.slice(2))
  const deck = course.letters.at(-1)
  switch (line.slice(0, 2)) {
    case '@ ': return void Object.assign(course, { id: c[0], name: c[1], native: c[2], voice: c[3], minutes: Number(c[4]), unit: c[5] ?? '' })
    case '? ': return void course.secret.questions.push({ id: c[0], ...phrase(c.slice(1)) })
    case '* ': return void course.secret.items.push({ icon: c[0], ...phrase(c.slice(1)), yes: c[4] ? c[4].split(' ') : [] })
    case '# ': return void course.levels.push({ title: c[0], goal: c[1], challenge: c[2], lessons: [] })
    case '= ': return void course.levels.at(-1)!.lessons.push((lesson = { id: c[0], kind: c[1] as Lesson['kind'], place: c[2] as Lesson['place'], title: c[3], can: c[4], lines: [], words: [], slots: [], tip: '', check: { q: '', options: [], why: '' } }))
    case 'L ': return void lesson.lines.push({ who: c[0], ...phrase(c.slice(1)) })
    case 'W ': return void lesson.words.push(phrase(c))
    case 'F ': return void (lesson.frame = phrase(c))
    case 'X ': return void lesson.slots.push(phrase(c))
    case 'T ': return void (lesson.tip = line.slice(2))
    // La primera opción es la correcta; la app las baraja.
    case 'Q ': return void (lesson.check = { q: c[0], options: [1, 3, 5].map((k) => ({ t: c[k], r: c[k + 1] })), why: c[7] })
    case '! ': return void course.letters.push({ title: c[0], items: [] })
  }
  const m = /^(\S+) (\S+) (.+)$/.exec(line)
  if (!deck || !m) throw new Error(`Línea ${i + 1} sin formato: ${line}`)
  deck.items.push({ t: m[1], r: m[2], hint: m[3] })
})

const issues = validateCourse(course)
issues.forEach((x) => console.log(`✗ ${x}`))
if (issues.length) process.exit(1)
writeFileSync(`src/content/idiomas/${id}.json`, `${JSON.stringify(course, null, 1)}\n`)
const ls = course.levels.flatMap((l) => l.lessons)
console.log(`✓ ${course.name}: ${course.levels.length} niveles · ${ls.length} lecciones · ${course.letters.reduce((n, d) => n + d.items.length, 0)} letras`)

import { normalize } from './normalize'
import type { Book, Concept } from '@/content/schema'

export interface SearchHit {
  kind: 'book' | 'chapter' | 'idea' | 'concept'
  title: string
  context: string
  snippet: string
  route: string
  score: number
}

function snippetAround(text: string, q: string, size = 160): string {
  const i = normalize(text).indexOf(q)
  if (i < 0) return text.slice(0, size) + (text.length > size ? '…' : '')
  const start = Math.max(0, i - 60)
  return (start > 0 ? '…' : '') + text.slice(start, start + size) + (start + size < text.length ? '…' : '')
}

/**
 * Busca sin importar mayúsculas ni tildes en libros, capítulos, ideas y conceptos.
 * Más puntaje si la coincidencia está en el título. Máximo `limit` resultados.
 */
export function search(query: string, books: Book[], concepts: Concept[], limit = 50): SearchHit[] {
  const q = normalize(query)
  if (q.length < 2) return []
  const hits: SearchHit[] = []
  const has = (s: string | undefined) => !!s && normalize(s).includes(q)

  for (const c of concepts) {
    if (has(c.term) || has(c.english)) hits.push({ kind: 'concept', title: c.term, context: 'Concepto', snippet: c.definition, route: `/concepto/${c.slug}`, score: 100 })
    else if (has(c.definition)) hits.push({ kind: 'concept', title: c.term, context: 'Concepto', snippet: snippetAround(c.definition, q), route: `/concepto/${c.slug}`, score: 40 })
  }
  for (const b of books) {
    if (has(b.title) || has(b.titleEs) || has(b.author)) hits.push({ kind: 'book', title: b.title, context: b.author, snippet: b.intro.slice(0, 160) + '…', route: `/libro/${b.slug}`, score: 90 })
    for (const ch of b.chapters) {
      const route = `/libro/${b.slug}/${ch.number}`
      const ctx = `${b.title} · cap. ${ch.number}`
      if (has(ch.title)) hits.push({ kind: 'chapter', title: ch.title, context: ctx, snippet: ch.centralIdea, route, score: 80 })
      else if (has(ch.centralIdea) || has(ch.lede)) hits.push({ kind: 'chapter', title: ch.title, context: ctx, snippet: snippetAround(has(ch.centralIdea) ? ch.centralIdea : ch.lede, q), route, score: 50 })
      for (const idea of ch.ideas) {
        if (has(idea.title)) hits.push({ kind: 'idea', title: idea.title, context: `${ctx}: ${ch.title}`, snippet: snippetAround(idea.story, q), route, score: 70 })
        else {
          const field = [idea.story, idea.simple, idea.lesson].find((s) => has(s))
          if (field) hits.push({ kind: 'idea', title: idea.title, context: `${ctx}: ${ch.title}`, snippet: snippetAround(field, q), route, score: 30 })
        }
      }
    }
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, limit)
}

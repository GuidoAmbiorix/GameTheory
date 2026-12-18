import type { Book, Concept, Curriculum } from './schema'
import type { ContentBundle } from '@/db/seed'
import concepts from './concepts.json'
import curriculum from './curriculum.json'

const modules = import.meta.glob<Book>('./books/*.json', { eager: true, import: 'default' })

export const bundle: ContentBundle = {
  books: Object.values(modules).sort((a, b) => a.order - b.order),
  concepts: concepts as Concept[],
  curriculum: curriculum as Curriculum,
}

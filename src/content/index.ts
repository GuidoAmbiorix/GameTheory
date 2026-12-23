import type { Book, Concept, Curriculum } from './schema'
import type { ContentBundle } from '@/db/seed'
import concepts from './concepts.json'
import curriculum from './curriculum.json'
import { adultArea, adultBooks } from './adult'

const modules = import.meta.glob<Book>('./books/*.json', { eager: true, import: 'default' })

export const bundle: ContentBundle = {
  books: [...Object.values(modules), ...adultBooks].sort((a, b) => a.order - b.order),
  concepts: [...(concepts as Concept[]), ...(adultArea?.concepts ?? [])],
  curriculum: adultArea ? { ...(curriculum as Curriculum), levels: [...(curriculum as Curriculum).levels, adultArea.level] } : (curriculum as Curriculum),
}

import type { Book, Concept, Level } from './schema'
import type { PathLevel } from '@/modules/specialties/paths'
import type { Specialty } from '@/modules/specialties/specialties'

/** Especialización para adultos: su contenido vive aparte, en la carpeta `sexualidad`. Sin la carpeta, no existe. */
export interface AdultArea {
  specialty: Specialty
  path: PathLevel[]
  level: Level
  concepts: Concept[]
}

const areas = import.meta.glob<AdultArea>('./sexualidad/area.json', { eager: true, import: 'default' })
const files = import.meta.glob<Book>('./sexualidad/books/*.json', { eager: true, import: 'default' })

export const adultArea: AdultArea | undefined = Object.values(areas)[0]
export const adultBooks: Book[] = Object.values(files)

import { computed } from 'vue'
import { useLive } from '@/modules/shared/composables/useLive'
import { listBooks } from '@/db/queries'
import type { StudyKind } from '@/db/database'
import { courses, loadCourses } from '@/modules/languages/courses'
import { SPECIALTIES, specialtyOf } from '@/modules/specialties/specialties'

export interface Subject {
  /** `tipo:referencia` */
  id: string
  kind: StudyKind
  ref: string
  name: string
}
/** Lo que se puede poner en el calendario. Lo de adultos no se ofrece aquí: el calendario se ve en la portada. */
export function useSubjects() {
  loadCourses().catch((e) => console.error('[idiomas]', e))
  const books = useLive(listBooks, [])
  const languages = computed<Subject[]>(() => courses.value.map((c) => ({ id: `idioma:${c.id}`, kind: 'idioma', ref: c.id, name: c.name })))
  const areas = SPECIALTIES.filter((s) => !s.adult && !s.courses).map<Subject>((s) => ({ id: `ruta:${s.id}`, kind: 'ruta', ref: s.id, name: s.name }))
  const titles = computed<Subject[]>(() =>
    books.value.filter((b) => specialtyOf(b.slug) && !specialtyOf(b.slug)?.adult).map<Subject>((b) => ({ id: `libro:${b.slug}`, kind: 'libro', ref: b.slug, name: b.title })).sort((a, b) => a.name.localeCompare(b.name)),
  )
  const find = (id: string) => [...languages.value, ...areas, ...titles.value].find((s) => s.id === id)
  return { languages, areas, titles, find }
}

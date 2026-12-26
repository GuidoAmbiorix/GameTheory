import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useLive } from '@/modules/shared/composables/useLive'
import { courseById, courses, courseState, loadCourses, type CourseState } from './courses'

/** El idioma de la ruta y tu avance en él. */
export function useCourse() {
  const route = useRoute()
  const id = computed(() => String(route.params.id))
  const failed = ref(false)
  loadCourses().catch(() => (failed.value = true))
  const course = computed(() => (courses.value.length ? courseById(id.value) : undefined))
  const missing = computed(() => failed.value || (courses.value.length > 0 && !course.value))
  const state = useLive<CourseState | null>(async () => (course.value ? courseState(course.value) : null), null, () => course.value)
  return { id, course, missing, state }
}

const KEY = 'gt-pronunciacion'
const roman = ref(true)
try {
  roman.value = localStorage.getItem(KEY) !== 'no'
} catch {
  /* sin almacenamiento */
}
watch(roman, (v) => {
  try {
    localStorage.setItem(KEY, v ? 'si' : 'no')
  } catch {
    /* sin almacenamiento */
  }
})
/** Ver o esconder la pronunciación en letras latinas; se recuerda en este dispositivo. */
export const useRoman = () => roman

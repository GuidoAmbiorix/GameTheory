import type { RouteRecordRaw } from 'vue-router'

// Los niveles 11 a 15 del temario son la primera lectura de estas especializaciones.
const OPENING = ['palabra', 'capital', 'mente', 'logica', 'historia']

export const specialtiesRoutes: RouteRecordRaw[] = [
  { path: 'especializacion', name: 'specialties', component: () => import('./views/SpecialtiesView.vue'), meta: { title: 'Especialización' } },
  // Enlaces de antes de dividir la ruta.
  {
    path: 'especializacion/:n(\\d+)',
    redirect: (to) => {
      const n = Number(to.params.n)
      return n <= 10 ? `/especializacion/estrategia/${n}` : `/especializacion/${OPENING[n - 11] ?? ''}`
    },
  },
  { path: 'especialidad/:id', redirect: (to) => `/especializacion/${String(to.params.id)}` },
  { path: 'especializacion/idiomas', name: 'languages', component: () => import('@/modules/languages/views/LanguagesView.vue'), meta: { title: 'Idiomas' } },
  { path: 'especializacion/estrategia/:level', name: 'level', component: () => import('@/modules/curriculum/views/LevelView.vue'), meta: { title: 'Nivel' } },
  { path: 'especializacion/:id', name: 'specialty', component: () => import('./views/SpecialtyView.vue'), meta: { title: 'Especialización' } },
  { path: 'especializacion/:id/:level', name: 'path-level', component: () => import('./views/PathLevelView.vue'), meta: { title: 'Nivel' } },
]

import type { RouteRecordRaw } from 'vue-router'

export const exercisesRoutes: RouteRecordRaw[] = [
  { path: 'ejercicios', name: 'exercises', component: () => import('./views/ExercisesView.vue'), meta: { title: 'Ejercicios' } },
]

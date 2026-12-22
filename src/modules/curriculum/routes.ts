import type { RouteRecordRaw } from 'vue-router'

export const curriculumRoutes: RouteRecordRaw[] = [
  { path: '', name: 'home', component: () => import('./views/HomeView.vue'), meta: { title: 'Inicio' } },
]

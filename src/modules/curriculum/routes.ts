import type { RouteRecordRaw } from 'vue-router'

export const curriculumRoutes: RouteRecordRaw[] = [
  { path: '', name: 'home', component: () => import('./views/HomeView.vue'), meta: { title: 'Inicio' } },
  { path: 'especializacion', name: 'levels', component: () => import('./views/LevelsView.vue'), meta: { title: 'Especialización' } },
  { path: 'especializacion/:level', name: 'level', component: () => import('./views/LevelView.vue'), meta: { title: 'Nivel' } },
]

import type { RouteRecordRaw } from 'vue-router'

export const gymRoutes: RouteRecordRaw[] = [
  { path: 'juegos/ciencia', name: 'gym-science', component: () => import('./views/ScienceView.vue'), meta: { title: 'Qué dice la ciencia' } },
  { path: 'juegos/gimnasio/:id', name: 'gym', component: () => import('./views/GymView.vue'), meta: { title: 'Gimnasio mental' } },
]

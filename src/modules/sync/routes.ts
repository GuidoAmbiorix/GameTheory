import type { RouteRecordRaw } from 'vue-router'

export const syncRoutes: RouteRecordRaw[] = [
  { path: 'partida', name: 'save', component: () => import('./views/SaveView.vue'), meta: { title: 'Mi silla' } },
]

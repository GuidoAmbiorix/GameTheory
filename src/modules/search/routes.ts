import type { RouteRecordRaw } from 'vue-router'

export const searchRoutes: RouteRecordRaw[] = [
  { path: 'buscar', name: 'search', component: () => import('./views/SearchView.vue'), meta: { title: 'Buscar' } },
]

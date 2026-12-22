import type { RouteRecordRaw } from 'vue-router'

export const membersRoutes: RouteRecordRaw[] = [{ path: 'mesa', name: 'table', component: () => import('./views/TableView.vue'), meta: { title: 'La mesa' } }]

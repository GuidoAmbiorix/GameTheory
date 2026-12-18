import type { RouteRecordRaw } from 'vue-router'

export const notesRoutes: RouteRecordRaw[] = [
  { path: 'notas', name: 'notes', component: () => import('./views/NotesView.vue'), meta: { title: 'Notas y marcadores' } },
]

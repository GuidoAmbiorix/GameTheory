import type { RouteRecordRaw } from 'vue-router'

export const rpgRoutes: RouteRecordRaw[] = [
  { path: 'personaje', name: 'character', component: () => import('./views/CharacterView.vue'), meta: { title: 'Personaje' } },
]

import type { RouteRecordRaw } from 'vue-router'

export const conceptsRoutes: RouteRecordRaw[] = [
  { path: 'conceptos', name: 'glossary', component: () => import('./views/GlossaryView.vue'), meta: { title: 'Conceptos' } },
  { path: 'concepto/:slug', name: 'concept', component: () => import('./views/ConceptView.vue'), meta: { title: 'Concepto' } },
]

import type { RouteRecordRaw } from 'vue-router'

export const libraryRoutes: RouteRecordRaw[] = [
  { path: 'biblioteca', name: 'library', component: () => import('./views/LibraryView.vue'), meta: { title: 'Biblioteca' } },
  { path: 'libro/:slug', name: 'book', component: () => import('./views/BookView.vue'), meta: { title: 'Libro' } },
  { path: 'libro/:slug/:chapter', name: 'chapter', component: () => import('./views/ChapterView.vue'), meta: { title: 'Capítulo' } },
]

import type { RouteRecordRaw } from 'vue-router'

export const languagesRoutes: RouteRecordRaw[] = [
  { path: 'idiomas', redirect: '/especializacion/idiomas' },
  { path: 'idiomas/:id', name: 'course', component: () => import('./views/CourseView.vue'), meta: { title: 'Idioma' } },
  { path: 'idiomas/:id/hablar/:level?', name: 'language-talk', component: () => import('./views/TalkView.vue'), meta: { title: 'Hablar' } },
  { path: 'idiomas/:id/capitulos', name: 'chapters', component: () => import('./views/ChaptersView.vue'), meta: { title: 'Capítulos' } },
  { path: 'idiomas/:id/diccionario', name: 'dictionary', component: () => import('./views/DictionaryView.vue'), meta: { title: 'Diccionario' } },
  // Partes retiradas: quien las tuviera abiertas vuelve al curso.
  { path: 'idiomas/:id/:old(leccion|tarjetas|letras|juegos)/:rest(.*)?', redirect: (to) => `/idiomas/${String(to.params.id)}` },
]

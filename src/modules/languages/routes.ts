import type { RouteRecordRaw } from 'vue-router'

export const languagesRoutes: RouteRecordRaw[] = [
  { path: 'idiomas', redirect: '/especializacion/idiomas' },
  { path: 'idiomas/:id', name: 'course', component: () => import('./views/CourseView.vue'), meta: { title: 'Idioma' } },
  { path: 'idiomas/:id/hablar/:level?', name: 'language-talk', component: () => import('./views/TalkView.vue'), meta: { title: 'Hablar' } },
  // Partes retiradas: quien las tuviera abiertas vuelve al curso.
  { path: 'idiomas/:id/:old(leccion|tarjetas|letras|juegos)/:rest(.*)?', redirect: (to) => `/idiomas/${String(to.params.id)}` },
]

import type { RouteRecordRaw } from 'vue-router'

export const languagesRoutes: RouteRecordRaw[] = [
  { path: 'idiomas', redirect: '/especializacion/idiomas' },
  { path: 'idiomas/:id', name: 'course', component: () => import('./views/CourseView.vue'), meta: { title: 'Idioma' } },
  { path: 'idiomas/:id/leccion/:lesson', name: 'language-lesson', component: () => import('./views/LessonView.vue'), meta: { title: 'Lección' } },
  { path: 'idiomas/:id/hablar/:level?', name: 'language-talk', component: () => import('./views/TalkView.vue'), meta: { title: 'Hablar' } },
  { path: 'idiomas/:id/tarjetas', name: 'cards', component: () => import('./views/CardsView.vue'), meta: { title: 'Repaso' } },
  { path: 'idiomas/:id/letras', name: 'letters', component: () => import('./views/LettersView.vue'), meta: { title: 'Letras' } },
  { path: 'idiomas/:id/juegos/:game?', name: 'language-games', component: () => import('./views/LangGamesView.vue'), meta: { title: 'Juegos de idioma' } },
]

import type { RouteRecordRaw } from 'vue-router'

export const gamesRoutes: RouteRecordRaw[] = [
  { path: 'juegos', name: 'games', component: () => import('./views/GamesHub.vue'), meta: { title: 'Juegos' } },
  { path: 'juegos/escuelas', name: 'schools', component: () => import('@/modules/school/SchoolsView.vue'), meta: { title: 'Escuelas' } },
  { path: 'juegos/:game/escuela', name: 'school', component: () => import('@/modules/school/SchoolView.vue'), meta: { title: 'Escuela' } },
  { path: 'juegos/:game/escuela/:module', name: 'school-module', component: () => import('@/modules/school/ModuleView.vue'), meta: { title: 'Escuela' } },
  { path: 'juegos/:game', name: 'game', component: () => import('./views/GameLobby.vue'), meta: { title: 'Juegos' } },
  { path: 'juegos/:game/leccion/:lesson', name: 'game-lesson', component: () => import('./views/LessonView.vue'), meta: { title: 'Lección' } },
  { path: 'juegos/:game/jugar/:level', name: 'game-play', component: () => import('./views/PlayView.vue'), meta: { title: 'Partida' } },
]

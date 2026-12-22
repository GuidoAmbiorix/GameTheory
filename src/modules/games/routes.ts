import type { RouteRecordRaw } from 'vue-router'

export const gamesRoutes: RouteRecordRaw[] = [
  { path: 'juegos', name: 'games', component: () => import('./views/GamesHub.vue'), meta: { title: 'Juegos' } },
  { path: 'juegos/domino/escuela', name: 'domino-school', component: () => import('./domino/school/SchoolView.vue'), meta: { title: 'Escuela de dominó' } },
  { path: 'juegos/domino/escuela/:module', name: 'domino-module', component: () => import('./domino/school/ModuleView.vue'), meta: { title: 'Escuela de dominó' } },
  { path: 'juegos/:game', name: 'game', component: () => import('./views/GameLobby.vue'), meta: { title: 'Juegos' } },
  { path: 'juegos/:game/leccion/:lesson', name: 'game-lesson', component: () => import('./views/LessonView.vue'), meta: { title: 'Lección' } },
  { path: 'juegos/:game/jugar/:level', name: 'game-play', component: () => import('./views/PlayView.vue'), meta: { title: 'Partida' } },
]

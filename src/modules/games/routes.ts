import type { RouteRecordRaw } from 'vue-router'

export const gamesRoutes: RouteRecordRaw[] = [
  { path: 'juegos', name: 'games', component: () => import('./views/GamesHub.vue'), meta: { title: 'Juegos' } },
  { path: 'juegos/:game', name: 'game', component: () => import('./views/GameLobby.vue'), meta: { title: 'Juegos' } },
  { path: 'juegos/:game/leccion/:lesson', name: 'game-lesson', component: () => import('./views/LessonView.vue'), meta: { title: 'Lección' } },
  { path: 'juegos/:game/jugar/:level', name: 'game-play', component: () => import('./views/PlayView.vue'), meta: { title: 'Partida' } },
]

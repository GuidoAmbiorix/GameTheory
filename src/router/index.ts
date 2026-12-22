import { createRouter, createWebHashHistory } from 'vue-router'
import DefaultLayout from '@/modules/shared/layouts/DefaultLayout.vue'
import { curriculumRoutes } from '@/modules/curriculum/routes'
import { libraryRoutes } from '@/modules/library/routes'
import { conceptsRoutes } from '@/modules/concepts/routes'
import { exercisesRoutes } from '@/modules/exercises/routes'
import { notesRoutes } from '@/modules/notes/routes'
import { searchRoutes } from '@/modules/search/routes'
import { rpgRoutes } from '@/modules/rpg/routes'
import { syncRoutes } from '@/modules/sync/routes'
import { gamesRoutes } from '@/modules/games/routes'
import { gymRoutes } from '@/modules/gym/routes'

const router = createRouter({
  // Hash: la app funciona sin configurar el servidor para rutas profundas.
  history: createWebHashHistory(),
  routes: [
    {
      path: '/',
      component: DefaultLayout,
      children: [...curriculumRoutes, ...libraryRoutes, ...conceptsRoutes, ...exercisesRoutes, ...notesRoutes, ...searchRoutes, ...rpgRoutes, ...syncRoutes, ...gamesRoutes, ...gymRoutes],
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior: (to, _from, saved) => saved ?? (to.hash ? { el: to.hash, top: 80 } : { top: 0 }),
})

router.afterEach((to) => {
  const t = to.meta.title as string | undefined
  document.title = t ? `${t} · Game Theory` : 'Game Theory'
})

export default router

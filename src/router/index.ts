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
import { languagesRoutes } from '@/modules/languages/routes'
import { calendarRoutes } from '@/modules/calendar/routes'
import { membersRoutes } from '@/modules/members/routes'
import { specialtiesRoutes } from '@/modules/specialties/routes'

const router = createRouter({
  // Hash: la app funciona sin configurar el servidor para rutas profundas.
  history: createWebHashHistory(),
  routes: [
    {
      path: '/',
      component: DefaultLayout,
      children: [...curriculumRoutes, ...libraryRoutes, ...conceptsRoutes, ...exercisesRoutes, ...notesRoutes, ...searchRoutes, ...rpgRoutes, ...syncRoutes, ...gamesRoutes, ...gymRoutes, ...specialtiesRoutes, ...languagesRoutes, ...calendarRoutes, ...membersRoutes],
    },
    { path: '/admin', name: 'admin', component: () => import('@/modules/members/views/AdminView.vue'), meta: { title: 'Administrar la mesa', open: true } },
    { path: '/idiomas/:id/manhwa/:chapter', name: 'comic', component: () => import('@/modules/languages/views/ComicView.vue'), meta: { title: 'Manhwa' } },
    { path: '/idiomas/:id/novela/:chapter', name: 'novel', component: () => import('@/modules/languages/views/NovelView.vue'), meta: { title: 'Novela' } },
    { path: '/a-oscuras/:slug/:chapter', name: 'dark', component: () => import('@/modules/immersion/DarkView.vue'), meta: { title: 'A oscuras' } },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior: (to, _from, saved) => saved ?? (to.hash ? { el: to.hash, top: 80 } : { top: 0 }),
})

router.afterEach((to) => {
  const t = to.meta.title as string | undefined
  document.title = t ? `${t} · The Society` : 'The Society'
})

export default router

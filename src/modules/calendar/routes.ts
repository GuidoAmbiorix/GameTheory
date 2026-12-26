import type { RouteRecordRaw } from 'vue-router'

export const calendarRoutes: RouteRecordRaw[] = [{ path: 'calendario', name: 'calendar', component: () => import('./views/CalendarView.vue'), meta: { title: 'Calendario' } }]

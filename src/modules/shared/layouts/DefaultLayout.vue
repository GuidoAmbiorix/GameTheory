<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { IconHome, IconRoute, IconBooks, IconBulb, IconPencil, IconNotes, IconSearch, IconMoon, IconSun, IconMenu2, IconX, IconLock } from '@tabler/icons-vue'
import { useLayoutStore } from '@/stores/layout'
import { useLockStore } from '@/stores/lock'

const layout = useLayoutStore()
const lock = useLockStore()
const route = useRoute()
const router = useRouter()
const q = ref('')

const nav = [
  { to: '/', label: 'Inicio', icon: IconHome },
  { to: '/especializacion', label: 'Especialización', icon: IconRoute },
  { to: '/biblioteca', label: 'Biblioteca', icon: IconBooks },
  { to: '/conceptos', label: 'Conceptos', icon: IconBulb },
  { to: '/ejercicios', label: 'Ejercicios', icon: IconPencil },
  { to: '/notas', label: 'Notas y marcadores', icon: IconNotes },
]
const isActive = (to: string) => (to === '/' ? route.path === '/' : route.path.startsWith(to))

function search() {
  if (q.value.trim()) router.push({ name: 'search', query: { q: q.value.trim() } })
}
watch(() => route.fullPath, () => (layout.sidebarOpen = false))
</script>

<template>
  <div class="flex min-h-screen">
    <aside
      class="fixed inset-y-0 left-0 z-30 flex w-64 -translate-x-full flex-col gap-6 overflow-y-auto border-r border-line bg-surface p-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0"
      :class="{ 'translate-x-0': layout.sidebarOpen }"
    >
      <div class="flex items-center justify-between">
        <RouterLink to="/" class="flex items-center gap-2.5">
          <span class="grid grid-cols-2 gap-1" aria-hidden="true">
            <i class="h-2.5 w-2.5 rounded-full bg-red"></i><i class="h-2.5 w-2.5 rounded-full bg-teal"></i>
            <i class="h-2.5 w-2.5 rounded-full bg-gold"></i><i class="h-2.5 w-2.5 rounded-full bg-violet"></i>
          </span>
          <span class="font-display text-[17px] font-extrabold">Game Theory</span>
        </RouterLink>
        <button class="lg:hidden" aria-label="Cerrar menú" @click="layout.sidebarOpen = false"><IconX :size="22" /></button>
      </div>
      <nav class="flex flex-col gap-1" aria-label="Principal">
        <RouterLink
          v-for="item in nav"
          :key="item.to"
          :to="item.to"
          class="flex items-center gap-3 rounded-xl px-3 py-2 font-semibold transition"
          :class="isActive(item.to) ? 'bg-ink text-bg' : 'text-muted hover:bg-bg hover:text-ink'"
        >
          <component :is="item.icon" :size="20" stroke-width="1.8" />
          {{ item.label }}
        </RouterLink>
      </nav>
      <button class="btn-ghost mt-auto justify-center" @click="layout.toggleDark()">
        <IconSun v-if="layout.isDark" :size="18" /><IconMoon v-else :size="18" />
        {{ layout.isDark ? 'Modo claro' : 'Modo oscuro' }}
      </button>
      <button class="btn-ghost -mt-4 justify-center" @click="lock.lock()">
        <IconLock :size="18" /> Bloquear
      </button>
    </aside>
    <div v-if="layout.sidebarOpen" class="fixed inset-0 z-20 bg-black/40 lg:hidden" @click="layout.sidebarOpen = false"></div>

    <div class="flex min-w-0 flex-1 flex-col">
      <header class="sticky top-0 z-10 flex items-center gap-3 border-b border-line bg-bg/90 px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur sm:px-5">
        <button class="lg:hidden" aria-label="Abrir menú" @click="layout.sidebarOpen = true"><IconMenu2 :size="24" /></button>
        <form class="relative w-full max-w-lg" role="search" @submit.prevent="search">
          <IconSearch :size="18" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input id="global-search" v-model="q" type="search" class="field pl-9" placeholder="Buscar conceptos, ideas, capítulos…" aria-label="Buscar" />
        </form>
      </header>
      <main class="mx-auto w-full max-w-[1040px] px-4 pb-24 pt-6 sm:px-5 sm:pt-8">
        <RouterView />
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  IconHome, IconRoute, IconBooks, IconBulb, IconPencil, IconNotes, IconSearch, IconLock,
  IconUserBolt, IconDeviceGamepad2, IconDots, IconX, IconChessKnight,
} from '@tabler/icons-vue'
import { useLayoutStore } from '@/stores/layout'
import { useLockStore } from '@/stores/lock'
import PlayerChip from '@/modules/rpg/components/PlayerChip.vue'
import RpgToasts from '@/modules/rpg/components/RpgToasts.vue'
import { useSyncStore } from '@/stores/sync'

const layout = useLayoutStore()
const lock = useLockStore()
const route = useRoute()
const router = useRouter()
const q = ref('')

const nav = [
  { to: '/', label: 'Inicio', icon: IconHome },
  { to: '/especializacion', label: 'Especialización', short: 'Ruta', icon: IconRoute },
  { to: '/biblioteca', label: 'Biblioteca', icon: IconBooks },
  { to: '/personaje', label: 'Personaje', icon: IconUserBolt },
  { to: '/conceptos', label: 'Conceptos', icon: IconBulb },
  { to: '/ejercicios', label: 'Ejercicios', icon: IconPencil },
  { to: '/notas', label: 'Notas y marcadores', short: 'Notas', icon: IconNotes },
  { to: '/partida', label: 'Partida', icon: IconDeviceGamepad2 },
]
const tabs = nav.filter((n) => ['/', '/especializacion', '/biblioteca', '/personaje'].includes(n.to))
const more = nav.filter((n) => !tabs.includes(n))
const isActive = (to: string) => (to === '/' ? route.path === '/' : route.path.startsWith(to))
const moreActive = computed(() => more.some((m) => isActive(m.to)))
const reading = computed(() => route.name === 'chapter')

function search() {
  if (q.value.trim()) router.push({ name: 'search', query: { q: q.value.trim() } })
}
watch(() => route.fullPath, () => (layout.sidebarOpen = false))

const sync = useSyncStore()
onMounted(() => sync.start())
const link = computed(() =>
  sync.status === 'off' ? { text: 'PARTIDA LOCAL', dot: 'bg-muted' }
  : sync.status === 'error' ? { text: 'SIN SINCRONIZAR', dot: 'bg-red' }
  : sync.status === 'offline' ? { text: 'SIN CONEXIÓN', dot: 'bg-gold' }
  : { text: 'CONECTADO', dot: 'bg-teal shadow-[0_0_10px_rgb(var(--gt-teal))]' })
</script>

<template>
  <div class="flex min-h-screen">
    <!-- Barra lateral (escritorio) -->
    <aside class="sticky top-0 hidden h-screen w-60 flex-none flex-col gap-6 overflow-y-auto border-r border-line bg-bg/80 p-5 backdrop-blur lg:flex">
      <RouterLink to="/" class="flex items-center gap-2.5">
        <span class="grid h-9 w-9 place-items-center rounded-lg border border-teal/50 bg-teal-soft text-teal"><IconChessKnight :size="20" /></span>
        <span class="font-display text-[18px] font-bold leading-none">Game <span class="text-teal">Theory</span></span>
      </RouterLink>
      <RouterLink to="/partida" class="flex items-center gap-2 font-mono text-[11px] text-teal hover:underline">
        <span class="h-2 w-2 rounded-full" :class="link.dot"></span> JUGADOR 1 · {{ link.text }}
      </RouterLink>
      <PlayerChip />
      <nav class="flex flex-col gap-0.5" aria-label="Principal">
        <RouterLink
          v-for="item in nav"
          :key="item.to"
          :to="item.to"
          class="flex items-center gap-3 rounded-lg border px-3 py-2 text-[15px] font-medium transition"
          :class="isActive(item.to) ? 'border-teal/40 bg-teal-soft text-teal' : 'border-transparent text-muted hover:text-ink'"
        >
          <component :is="item.icon" :size="19" stroke-width="1.8" />
          {{ item.label }}
        </RouterLink>
      </nav>
      <button class="btn-ghost mt-auto justify-center" @click="lock.lock()"><IconLock :size="18" /> Bloquear</button>
    </aside>

    <div class="flex min-w-0 flex-1 flex-col">
      <header class="sticky top-0 z-20 flex items-center gap-3 border-b border-line bg-bg/85 px-4 py-2.5 pt-[max(0.625rem,env(safe-area-inset-top))] backdrop-blur sm:px-5">
        <RouterLink to="/" class="grid h-9 w-9 flex-none place-items-center rounded-lg border border-teal/50 bg-teal-soft text-teal lg:hidden" aria-label="Inicio">
          <IconChessKnight :size="20" />
        </RouterLink>
        <form class="relative w-full max-w-lg" role="search" @submit.prevent="search">
          <IconSearch :size="17" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input id="global-search" v-model="q" type="search" class="field py-1.5 pl-9 font-mono text-[14px]" placeholder="> buscar conceptos, ideas…" aria-label="Buscar" />
        </form>
        <PlayerChip compact class="ml-auto lg:hidden" />
      </header>
      <main class="mx-auto w-full px-4 pt-6 sm:px-5 sm:pt-8" :class="[reading ? 'max-w-[1280px]' : 'max-w-[1040px]', reading ? 'pb-6 pt-3 sm:pt-4' : 'pb-[calc(6rem+env(safe-area-inset-bottom))] lg:pb-16']">
        <RouterView />
      </main>
    </div>

    <RpgToasts />

    <!-- Pestañas inferiores (móvil y tablet) -->
    <nav v-show="!reading" class="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden" aria-label="Principal">
      <RouterLink
        v-for="item in tabs"
        :key="item.to"
        :to="item.to"
        class="flex flex-col items-center gap-0.5 py-2 font-mono text-[10.5px]"
        :class="isActive(item.to) ? 'text-teal' : 'text-muted'"
      >
        <component :is="item.icon" :size="22" stroke-width="1.8" />
        {{ item.short ?? item.label }}
      </RouterLink>
      <button class="flex flex-col items-center gap-0.5 py-2 font-mono text-[10.5px]" :class="moreActive ? 'text-teal' : 'text-muted'" @click="layout.sidebarOpen = true">
        <IconDots :size="22" stroke-width="1.8" /> Más
      </button>
    </nav>

    <!-- Hoja «Más» -->
    <div v-if="layout.sidebarOpen" class="fixed inset-0 z-40 bg-black/60 lg:hidden" @click="layout.sidebarOpen = false"></div>
    <div
      v-if="layout.sidebarOpen"
      class="fixed inset-x-0 bottom-0 z-50 flex flex-col gap-1 rounded-t-2xl border-t border-teal/40 bg-surface p-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:hidden"
      role="dialog"
      aria-label="Más secciones"
    >
      <div class="mb-2 flex items-center justify-between">
        <span class="eyebrow">// menú</span>
        <button aria-label="Cerrar" @click="layout.sidebarOpen = false"><IconX :size="22" /></button>
      </div>
      <RouterLink
        v-for="item in more"
        :key="item.to"
        :to="item.to"
        class="flex items-center gap-3 rounded-lg px-3 py-2.5 font-medium"
        :class="isActive(item.to) ? 'bg-teal-soft text-teal' : 'text-ink'"
      >
        <component :is="item.icon" :size="20" stroke-width="1.8" /> {{ item.label }}
      </RouterLink>
      <button class="flex items-center gap-3 rounded-lg px-3 py-2.5 font-medium text-red" @click="lock.lock()"><IconLock :size="20" /> Bloquear</button>
    </div>
  </div>
</template>

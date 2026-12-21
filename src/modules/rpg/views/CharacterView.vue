<script setup lang="ts">
import { computed, ref } from 'vue'
import { IconChessKnight, IconPencil, IconFlame } from '@tabler/icons-vue'
import { db } from '@/db/database'
import { useLive } from '@/modules/shared/composables/useLive'
import { useCharacterStore } from '@/stores/character'
import { MISSIONS_FOR_MASTERY, XP } from '../rules'

const store = useCharacterStore()
const c = computed(() => store.character)
const pct = computed(() => Math.round((c.value.into / c.value.need) * 100))
const editing = ref(false)
const draft = ref('')

function edit() {
  draft.value = store.name
  editing.value = true
}
async function save() {
  await store.setName(draft.value)
  editing.value = false
}

// Últimas misiones cumplidas, con el título de la idea y del libro.
const recent = useLive(async () => {
  const rows = (await db.missions.toArray()).sort((a, b) => b.doneAt.localeCompare(a.doneAt)).slice(0, 8)
  return Promise.all(
    rows.map(async (m) => {
      const [ch, book] = await Promise.all([db.chapters.get([m.bookSlug, m.chapter]), db.books.get(m.bookSlug)])
      return { ...m, idea: ch?.ideas[m.idea]?.title ?? 'Idea', book: book?.title ?? m.bookSlug }
    }),
  )
}, [])

const stats = computed(() => [
  { label: 'Páginas', value: c.value.stats.pages, xp: XP.page },
  { label: 'Capítulos', value: c.value.stats.chapters, xp: XP.chapter },
  { label: 'Libros', value: c.value.stats.books, xp: XP.book },
  { label: 'Misiones', value: c.value.stats.missions, xp: XP.mission },
])
const totalStars = computed(() => c.value.branches.reduce((s, b) => s + b.stars, 0))
</script>

<template>
  <div class="flex flex-col gap-8">
    <!-- Ficha del jugador -->
    <section class="card relative flex flex-col gap-5 overflow-hidden !p-5 sm:flex-row sm:items-center sm:!p-7">
      <div class="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_80%_at_0%_0%,rgba(163,230,53,.12),transparent)]" aria-hidden="true"></div>
      <div class="relative grid h-24 w-24 flex-none place-items-center rounded-2xl border border-teal/60 bg-teal-soft text-teal shadow-[0_0_30px_rgba(163,230,53,.2)]">
        <IconChessKnight :size="56" stroke-width="1.4" />
        <span class="absolute -bottom-2 -right-2 rounded-lg bg-teal px-2 py-0.5 font-mono text-[12px] font-bold text-bg">NV {{ c.level }}</span>
      </div>
      <div class="relative flex min-w-0 flex-1 flex-col gap-2">
        <span class="eyebrow">// ficha del jugador</span>
        <form v-if="editing" class="flex gap-2" @submit.prevent="save">
          <input v-model="draft" class="field max-w-xs" maxlength="32" aria-label="Nombre del personaje" autofocus />
          <button class="btn-primary">Guardar</button>
        </form>
        <h1 v-else class="flex items-center gap-2 text-[clamp(26px,5vw,38px)] font-bold">
          <span class="truncate">{{ store.name }}</span>
          <button class="text-muted hover:text-teal" aria-label="Cambiar nombre" @click="edit"><IconPencil :size="18" /></button>
        </h1>
        <span class="font-mono text-[13px] uppercase tracking-[0.14em] text-teal">{{ c.title }}</span>
        <span class="mt-1 block h-2.5 overflow-hidden rounded-full bg-line">
          <span class="block h-full rounded-full bg-teal shadow-[0_0_12px_rgb(var(--gt-teal)/.7)] transition-[width] duration-700" :style="{ width: pct + '%' }"></span>
        </span>
        <span class="flex flex-wrap justify-between gap-2 font-mono text-[12px] text-muted">
          <span>{{ c.into.toLocaleString('es') }} / {{ c.need.toLocaleString('es') }} XP al nivel {{ c.level + 1 }}</span>
          <span>{{ c.xp.toLocaleString('es') }} XP en total</span>
        </span>
      </div>
      <div class="relative flex flex-none flex-row gap-3 sm:flex-col">
        <span class="flex items-center gap-2 rounded-xl border border-line bg-bg px-3 py-2 font-mono text-[13px]">
          <IconFlame :size="18" class="text-gold" /> {{ c.streak }} {{ c.streak === 1 ? 'día' : 'días' }} de racha
        </span>
        <span class="flex items-center gap-2 rounded-xl border border-line bg-bg px-3 py-2 font-mono text-[13px]">
          <span class="text-gold">★</span> {{ totalStars }} / {{ c.branches.length * 3 }} estrellas
        </span>
      </div>
    </section>

    <!-- Estadísticas -->
    <section class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <div v-for="s in stats" :key="s.label" class="card flex flex-col gap-0.5 !p-4">
        <span class="eyebrow !text-muted">{{ s.label }}</span>
        <span class="text-[28px] font-bold">{{ s.value.toLocaleString('es') }}</span>
        <span class="font-mono text-[11px] text-teal">+{{ s.xp }} XP c/u</span>
      </div>
    </section>

    <!-- Árbol de habilidades -->
    <section class="flex flex-col gap-4">
      <div class="flex flex-col gap-1">
        <span class="eyebrow">// árbol de habilidades</span>
        <h2 class="text-2xl font-bold">Lo que estás aprendiendo a hacer</h2>
        <p class="text-[15px] text-muted">
          Cada nivel de la especialización es una rama. ★ al leer la mitad de sus libros, ★★ al terminarlos todos y ★★★ al cumplir además {{ MISSIONS_FOR_MASTERY }} misiones de la rama.
        </p>
      </div>
      <div class="grid gap-3 md:grid-cols-2">
        <RouterLink
          v-for="b in c.branches"
          :key="b.level"
          :to="`/especializacion/${b.level}`"
          class="card flex flex-col gap-3 !p-4 transition hover:border-teal/60"
          :class="b.stars === 0 ? 'opacity-80' : ''"
        >
          <div class="flex items-start gap-3">
            <span class="grid h-10 w-10 flex-none place-items-center rounded-lg border font-mono text-[13px] font-bold" :class="b.stars ? 'border-teal/60 bg-teal-soft text-teal' : 'border-line text-muted'">
              {{ String(b.level).padStart(2, '0') }}
            </span>
            <div class="flex min-w-0 flex-1 flex-col">
              <span class="font-bold leading-snug">{{ b.title }}</span>
              <span class="font-mono text-[11px] text-muted">{{ b.booksDone }}/{{ b.booksTotal }} libros · {{ Math.min(b.missions, MISSIONS_FOR_MASTERY) }}/{{ MISSIONS_FOR_MASTERY }} misiones</span>
            </div>
            <span class="flex-none text-[18px] tracking-[2px]" :aria-label="`${b.stars} de 3 estrellas`">
              <span v-for="i in 3" :key="i" :class="i <= b.stars ? 'text-gold drop-shadow-[0_0_6px_rgba(251,191,36,.6)]' : 'text-line'">★</span>
            </span>
          </div>
          <ul class="flex flex-col gap-1.5 border-t border-line pt-3">
            <li v-for="s in b.skills" :key="s" class="flex gap-2 text-[14px]" :class="b.stars ? 'text-ink' : 'text-muted'">
              <span class="flex-none" :class="b.stars ? 'text-teal' : 'text-line'">{{ b.stars ? '◆' : '◇' }}</span>
              <span>{{ s }}</span>
            </li>
          </ul>
        </RouterLink>
      </div>
    </section>

    <!-- Misiones -->
    <section class="flex flex-col gap-4">
      <div class="flex flex-col gap-1">
        <span class="eyebrow">// bitácora de misiones</span>
        <h2 class="text-2xl font-bold">Lo que ya aplicaste</h2>
      </div>
      <div v-if="recent.length" class="flex flex-col gap-2">
        <RouterLink
          v-for="m in recent"
          :key="m.id"
          :to="`/libro/${m.bookSlug}/${m.chapter}`"
          class="card flex items-center gap-3 !p-3.5 transition hover:border-teal/60"
        >
          <span class="font-mono text-[12px] text-teal">✓</span>
          <span class="min-w-0 flex-1">
            <span class="block truncate font-semibold">{{ m.idea }}</span>
            <span class="block truncate text-[13px] text-muted">{{ m.book }} · cap. {{ m.chapter }}</span>
          </span>
          <span class="flex-none font-mono text-[11px] text-teal">+{{ XP.mission }} XP</span>
        </RouterLink>
      </div>
      <p v-else class="card text-[15px] text-muted">
        Aún no hay misiones. Al leer un capítulo, cada idea trae una caja «Misión · En tu vida»: cuando la pongas en práctica en tu trabajo, pulsa «La apliqué».
      </p>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { IconArrowRight, IconCheck } from '@tabler/icons-vue'
import { useLive } from '@/modules/shared/composables/useLive'
import { booksProgress, nextToRead, toggleMission } from '@/db/queries'
import ProgressBar from '@/modules/shared/components/ProgressBar.vue'
import RoundTable from '@/modules/specialties/RoundTable.vue'
import { seatsFrom } from '@/modules/specialties/specialties'
import { actionOfDay } from '@/modules/specialties/action'
import { useCharacterStore } from '@/stores/character'
import { XP } from '@/modules/rpg/rules'

const progress = useLive(booksProgress, [])
const next = useLive(nextToRead, null)
const action = useLive(() => actionOfDay(), null)
const me = useCharacterStore()
const seats = computed(() => seatsFrom(progress.value))
const open = computed(() => seats.value.filter((s) => s.total))

function toggleAction() {
  const a = action.value
  if (a) toggleMission({ bookSlug: a.bookSlug, chapter: a.chapter, idea: a.idea, level: a.level }, !a.done)
}
</script>

<template>
  <div class="flex flex-col gap-12">
    <h1 class="sr-only">Una guía para la acción</h1>
    <section class="grid items-center gap-8 lg:grid-cols-[minmax(0,440px)_minmax(0,1fr)] lg:gap-14">
      <RoundTable class="mx-auto max-w-[440px]" :seats="seats" :level="me.character.level" :title="me.character.title" />

      <div class="flex flex-col gap-8">
        <div v-if="action" class="flex flex-col items-start gap-3">
          <p class="text-muted">Tu acción de hoy</p>
          <h2 class="!leading-[1.32] text-[clamp(20px,2.5vw,25px)] [text-wrap:pretty]">{{ action.life }}</h2>
          <p class="text-[14px] text-muted">
            {{ action.title }}. De <RouterLink :to="`/libro/${action.bookSlug}/${action.chapter}`" class="underline underline-offset-2 hover:text-teal">{{ action.book }}</RouterLink>
          </p>
          <button :class="action.done ? 'btn-ghost !border-teal/60 !text-teal' : 'btn-primary'" :aria-pressed="action.done" @click="toggleAction">
            <IconCheck v-if="action.done" :size="18" />{{ action.done ? `Hecha: +${XP.mission} XP` : 'La hice' }}
          </button>
        </div>

        <RouterLink v-if="next" :to="`/libro/${next.book.slug}/${next.chapter.number}`" class="group flex items-center gap-4 border-y border-line py-4">
          <span class="min-w-0 flex-1">
            <span class="block text-[14px] text-muted">Seguir leyendo</span>
            <span class="block font-semibold group-hover:text-teal">{{ next.chapter.title }}</span>
            <span class="block text-[14px] text-muted">{{ next.book.title }}, capítulo {{ next.chapter.number }}</span>
          </span>
          <IconArrowRight :size="20" class="flex-none text-teal" />
        </RouterLink>
      </div>
    </section>

    <section class="flex flex-col">
      <h2 class="mb-3 text-[28px]">Tus asientos abiertos</h2>
      <RouterLink v-for="s in open" :key="s.id" :to="`/especializacion/${s.id}`" class="group flex items-center gap-4 border-t border-line py-4 last:border-b">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" class="flex-none text-teal" aria-hidden="true"><path :d="s.icon" /></svg>
        <span class="flex min-w-0 flex-1 flex-col gap-1.5">
          <span class="font-semibold group-hover:text-teal">{{ s.name }}</span>
          <span class="text-[14.5px] text-muted">{{ s.trains }}</span>
          <ProgressBar :pct="Math.round(s.share * 100)" color="bg-[rgb(var(--gt-ox))]" />
        </span>
        <span class="flex-none tabular-nums">{{ Math.round(s.share * 100) }}&nbsp;%</span>
      </RouterLink>
      <RouterLink to="/especializacion" class="btn-ghost mt-5 self-start">Ver las nueve especializaciones</RouterLink>
    </section>
  </div>
</template>

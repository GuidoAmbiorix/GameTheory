<script setup lang="ts">
import type { BookProgress } from '@/db/queries'
import ProgressBar from '@/modules/shared/components/ProgressBar.vue'
import { specialtyOf } from '@/modules/specialties/specialties'
import { catalog } from '@/content/catalog'
import { chipBg, levelColor } from '@/modules/shared/colors'

defineProps<{ slug: string; progress?: BookProgress; detailed?: boolean }>()
</script>

<template>
  <!-- Cartucho: franja del nivel arriba, título y barra de progreso. -->
  <RouterLink v-if="progress" :to="`/libro/${slug}`" class="card group relative flex flex-col gap-2 overflow-hidden !p-4 !pt-5 transition hover:-translate-y-0.5 hover:border-teal">
    <span class="absolute inset-x-0 top-0 h-1" :class="chipBg[levelColor(progress.book.level)]"></span>
    <span class="flex items-center gap-2 font-mono text-[11px] text-muted">
      <span>{{ specialtyOf(slug)?.name }}</span>
      <span v-if="progress.pct === 100" class="ml-auto text-teal">✓ Completado</span>
    </span>
    <span class="font-bold leading-snug group-hover:text-teal">{{ progress.book.title }}</span>
    <span class="text-sm text-muted">{{ progress.book.author }}<template v-if="progress.book.year"> · {{ progress.book.year }}</template></span>
    <p v-if="detailed" class="text-[15px]">{{ progress.book.whyItMatters }}</p>
    <span v-if="progress.book.sourceNote?.startsWith('Escrito sin')" class="pill self-start bg-gold-soft text-gold">Escrito sin el libro delante</span>
    <span v-else-if="progress.book.sourceNote?.includes('temario')" class="pill self-start bg-gold-soft text-gold">Basado en el temario</span>
    <span v-else-if="progress.book.sourceNote?.includes('resumen')" class="pill self-start bg-gold-soft text-gold">Basado en un resumen</span>
    <span v-else-if="progress.book.sourceNote?.startsWith('Cubre')" class="pill self-start bg-gold-soft text-gold">Cobertura parcial</span>
    <span class="mt-auto pt-1"><ProgressBar :pct="progress.pct" /></span>
    <span class="font-mono text-[11px] text-muted">{{ progress.read }}/{{ progress.total }} cap · {{ progress.pct }}%</span>
  </RouterLink>
  <div v-else class="card flex flex-col gap-1.5 !p-4 opacity-60">
    <span class="font-bold">{{ catalog[slug]?.title ?? slug }}</span>
    <span class="text-sm text-muted">{{ catalog[slug]?.author }}</span>
    <span class="pill self-start bg-line text-muted">En preparación</span>
  </div>
</template>

<script setup lang="ts">
import type { BookProgress } from '@/db/queries'
import ProgressBar from '@/modules/shared/components/ProgressBar.vue'
import { catalog } from '@/content/catalog'

defineProps<{ slug: string; progress?: BookProgress; detailed?: boolean }>()
</script>

<template>
  <RouterLink v-if="progress" :to="`/libro/${slug}`" class="card flex flex-col gap-2 !p-4 transition hover:border-violet">
    <span class="font-bold">{{ progress.book.title }}</span>
    <span class="text-sm text-muted">{{ progress.book.author }}<template v-if="progress.book.year"> · {{ progress.book.year }}</template></span>
    <p v-if="detailed" class="text-[15px]">{{ progress.book.whyItMatters }}</p>
    <span v-if="progress.book.sourceNote?.includes('temario')" class="pill self-start bg-gold-soft text-gold">Basado en el temario</span>
    <span v-else-if="progress.book.sourceNote?.includes('resumen')" class="pill self-start bg-gold-soft text-gold">Basado en un resumen</span>
    <span v-else-if="progress.book.sourceNote?.startsWith('Cubre')" class="pill self-start bg-gold-soft text-gold">Cobertura parcial</span>
    <ProgressBar :pct="progress.pct" />
    <span class="font-mono text-xs text-muted">{{ progress.read }}/{{ progress.total }} capítulos · {{ progress.pct }}%</span>
  </RouterLink>
  <div v-else class="card flex flex-col gap-1.5 !p-4 opacity-60">
    <span class="font-bold">{{ catalog[slug]?.title ?? slug }}</span>
    <span class="text-sm text-muted">{{ catalog[slug]?.author }}</span>
    <span class="pill self-start bg-line text-muted">En preparación</span>
  </div>
</template>

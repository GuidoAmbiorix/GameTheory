<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { bundle } from '@/content'
import { search } from '../useSearch'
import PageHeader from '@/modules/shared/components/PageHeader.vue'

// La búsqueda recorre el contenido en memoria (los mismos JSON que se siembran en la DB): es instantánea.
const route = useRoute()
const q = computed(() => String(route.query.q ?? ''))
const hits = computed(() => search(q.value, bundle.books, bundle.concepts))
const kindLabel = { book: 'Libro', chapter: 'Capítulo', idea: 'Idea', concept: 'Concepto' } as const
const kindClass = { book: 'bg-violet-soft text-violet', chapter: 'bg-teal-soft text-teal', idea: 'bg-gold-soft text-gold', concept: 'bg-red-soft text-red' } as const
</script>

<template>
  <div class="flex flex-col gap-8">
    <PageHeader eyebrow="Búsqueda" :title="q ? `“${q}”` : 'Buscar'" :lede="q ? `${hits.length} resultados${hits.length === 50 ? ' (los 50 más relevantes)' : ''}` : 'Escribe arriba lo que quieres encontrar.'" />
    <RouterLink v-for="(h, i) in hits" :key="i" :to="h.route" class="card flex flex-col gap-1.5 !p-4 transition hover:border-violet">
      <div class="flex flex-wrap items-center gap-2">
        <span class="pill" :class="kindClass[h.kind]">{{ kindLabel[h.kind] }}</span>
        <span class="font-mono text-xs text-muted">{{ h.context }}</span>
      </div>
      <span class="font-display font-bold">{{ h.title }}</span>
      <span class="text-[15px] text-muted">{{ h.snippet }}</span>
    </RouterLink>
    <p v-if="q && !hits.length" class="text-muted">Sin resultados. Prueba con otra palabra o revisa el glosario.</p>
  </div>
</template>

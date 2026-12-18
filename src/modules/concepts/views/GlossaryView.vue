<script setup lang="ts">
import { computed, ref } from 'vue'
import { useLive } from '@/modules/shared/composables/useLive'
import { db } from '@/db/database'
import { normalize } from '@/modules/search/normalize'
import PageHeader from '@/modules/shared/components/PageHeader.vue'

const concepts = useLive(() => db.concepts.toArray(), [])
const counts = useLive(async () => {
  const m = new Map<string, number>()
  for (const l of await db.conceptLinks.toArray()) m.set(l.conceptSlug, (m.get(l.conceptSlug) ?? 0) + 1)
  return m
}, new Map<string, number>())
const filter = ref('')
const onlyUsed = ref(true)

const list = computed(() => {
  const f = normalize(filter.value)
  return concepts.value
    .filter((c) => (!onlyUsed.value || (counts.value.get(c.slug) ?? 0) > 0) && (!f || normalize(`${c.term} ${c.english ?? ''} ${c.definition}`).includes(f)))
    .sort((a, b) => a.term.localeCompare(b.term, 'es'))
})
const groups = computed(() => {
  const g = new Map<string, typeof list.value>()
  for (const c of list.value) {
    const letter = normalize(c.term)[0]?.toUpperCase() ?? '#'
    g.set(letter, [...(g.get(letter) ?? []), c])
  }
  return [...g.entries()]
})
</script>

<template>
  <div class="flex flex-col gap-8">
    <PageHeader eyebrow="Glosario enlazado" title="Conceptos" lede="Cada concepto con su definición y todos los capítulos, de todos los libros, donde aparece." />
    <div class="flex flex-wrap items-center gap-4">
      <input id="glossary-filter" v-model="filter" type="search" class="field max-w-md" placeholder="Filtrar conceptos…" aria-label="Filtrar conceptos" />
      <label class="flex items-center gap-2 text-[15px]"><input id="glossary-used" v-model="onlyUsed" type="checkbox" class="h-4 w-4 accent-violet" /> Solo los que aparecen en libros</label>
      <span class="font-mono text-sm text-muted">{{ list.length }} conceptos</span>
    </div>
    <section v-for="[letter, items] in groups" :key="letter" class="flex flex-col gap-3">
      <h2 class="font-display text-xl font-bold text-violet">{{ letter }}</h2>
      <div class="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr))]">
        <RouterLink v-for="c in items" :key="c.slug" :to="`/concepto/${c.slug}`" class="card flex flex-col gap-1.5 !p-4 transition hover:border-violet">
          <b class="font-display text-[15px]">{{ c.term }}<span v-if="c.english" class="font-body font-normal text-muted"> ({{ c.english }})</span></b>
          <p class="text-[15px] text-muted">{{ c.definition }}</p>
          <span class="font-mono text-xs text-muted">{{ counts.get(c.slug) ?? 0 }} capítulos</span>
        </RouterLink>
      </div>
    </section>
  </div>
</template>

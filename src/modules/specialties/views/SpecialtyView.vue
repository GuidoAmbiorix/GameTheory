<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { IconCheck } from '@tabler/icons-vue'
import PageHeader from '@/modules/shared/components/PageHeader.vue'
import { catalog } from '@/content/catalog'
import { useLive } from '@/modules/shared/composables/useLive'
import { booksProgress } from '@/db/queries'
import BookTile from '@/modules/library/components/BookTile.vue'
import { specialtyById } from '../specialties'
import { isDone, usePath } from '../usePath'

const route = useRoute()
const id = computed(() => String(route.params.id))
const area = computed(() => specialtyById(id.value))
const { levels, ready } = usePath(id)
const next = computed(() => levels.value.find((l) => l.total > l.read)?.n)
const progress = useLive(booksProgress, [])
const applied = computed(() => (area.value?.applied ?? []).map((slug) => ({ slug, info: progress.value.find((p) => p.book.slug === slug) })))
const title = (book: string, part?: number) => `${catalog[book]?.title ?? book}${part ? `, ${part === 1 ? 'primera' : 'segunda'} parte` : ''}`
</script>

<template>
  <div v-if="area" class="flex flex-col gap-8">
    <PageHeader :title="area.name" :lede="area.trains">
      <RouterLink to="/especializacion" class="text-[15px] text-teal underline underline-offset-4">Ver todas las especializaciones</RouterLink>
    </PageHeader>
    <h2 v-if="applied.length" class="text-[28px]">Práctica</h2>
    <ol v-if="ready" class="flex flex-col">
      <li v-for="l in levels" :key="l.n" class="relative grid gap-4 pb-6 last:pb-0 [grid-template-columns:52px_minmax(0,1fr)] sm:gap-5">
        <span v-if="l.n < levels.length" class="absolute bottom-0 left-[25px] top-[52px] w-0.5" :class="isDone(l) ? 'bg-teal' : 'bg-line'" aria-hidden="true"></span>
        <span class="grid h-[52px] w-[52px] place-items-center rounded-full border-2 text-xl font-semibold" :class="isDone(l) ? 'border-teal bg-teal text-bg' : next === l.n ? 'border-teal text-teal' : 'border-line text-muted'">
          <IconCheck v-if="isDone(l)" :size="26" aria-label="Completado" /><template v-else>{{ l.n }}</template>
        </span>
        <RouterLink :to="`/especializacion/${id}/${l.n}`" class="card group flex flex-col gap-1.5 transition hover:border-teal" :class="next === l.n ? '!border-teal/60' : ''">
          <span class="text-[14px] text-muted">Nivel {{ l.n }}<template v-if="next === l.n">, te toca este</template></span>
          <span class="font-display text-[22px] font-semibold leading-tight group-hover:text-teal">{{ l.title }}</span>
          <span class="text-[15.5px] text-muted">{{ l.goal }}</span>
          <span class="text-[15px]">{{ l.readings.map((r) => title(r.book, r.part)).join(' · ') }}</span>
          <span class="text-[14px] text-muted">
            <template v-if="l.total">{{ l.read }} de {{ l.total }} capítulos leídos</template>
            <template v-if="l.missing">{{ l.total ? '. ' : '' }}{{ l.readings.length === l.missing ? 'Lectura en preparación' : `${l.missing} en preparación` }}</template>
          </span>
        </RouterLink>
      </li>
    </ol>
    <section v-if="applied.length" class="flex flex-col gap-4">
      <h2 class="text-[28px]">Aplicada</h2>
      <p class="max-w-[66ch] text-muted">Cada novela es una ruta propia, sin su historia: imaginas la escena, entiendes qué enciende el deseo y la llevas a tu vida. La tensión sube de un nivel al siguiente.</p>
      <div class="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr))]">
        <BookTile v-for="b in applied" :key="b.slug" :slug="b.slug" :progress="b.info" detailed />
      </div>
    </section>
  </div>
  <div v-else class="flex flex-col items-start gap-4"><PageHeader title="Esa especialización no existe" /><RouterLink to="/especializacion" class="btn-ghost">Ver todas</RouterLink></div>
</template>

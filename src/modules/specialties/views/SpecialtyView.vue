<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { IconCheck } from '@tabler/icons-vue'
import PageHeader from '@/modules/shared/components/PageHeader.vue'
import { catalog } from '@/content/catalog'
import { specialtyById } from '../specialties'
import { isDone, usePath } from '../usePath'

const route = useRoute()
const id = computed(() => String(route.params.id))
const area = computed(() => specialtyById(id.value))
const { levels, ready } = usePath(id)
const next = computed(() => levels.value.find((l) => l.total > l.read)?.n)
const title = (book: string, part?: number) => `${catalog[book]?.title ?? book}${part ? `, ${part === 1 ? 'primera' : 'segunda'} parte` : ''}`
</script>

<template>
  <div v-if="area" class="flex flex-col gap-8">
    <PageHeader :title="area.name" :lede="area.trains">
      <RouterLink to="/especializacion" class="text-[15px] text-teal underline underline-offset-4">Ver las nueve especializaciones</RouterLink>
    </PageHeader>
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
  </div>
  <div v-else class="flex flex-col items-start gap-4"><PageHeader title="Esa especialización no existe" /><RouterLink to="/especializacion" class="btn-ghost">Ver las nueve</RouterLink></div>
</template>

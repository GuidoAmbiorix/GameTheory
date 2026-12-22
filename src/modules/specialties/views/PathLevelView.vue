<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { IconCircle, IconCircleCheckFilled } from '@tabler/icons-vue'
import { useLive } from '@/modules/shared/composables/useLive'
import { key, listChapters } from '@/db/queries'
import { catalog } from '@/content/catalog'
import PageHeader from '@/modules/shared/components/PageHeader.vue'
import { chaptersOf, PATH_LEVELS } from '../paths'
import { specialtyById } from '../specialties'
import { usePath } from '../usePath'

const route = useRoute()
const id = computed(() => String(route.params.id))
const n = computed(() => Number(route.params.level))
const area = computed(() => specialtyById(id.value))
const { levels, done } = usePath(id)
const level = computed(() => levels.value.find((l) => l.n === n.value))
const books = useLive(
  async () => Promise.all((level.value?.readings ?? []).map(async (r) => ({ ...r, chapters: chaptersOf(await listChapters(r.book), r) }))),
  [],
  () => `${id.value}/${n.value}/${levels.value.length}`,
)
</script>

<template>
  <div v-if="area && level" class="flex flex-col gap-9">
    <PageHeader :title="level.title" :lede="level.goal">
      <template #default>
        <p class="order-first text-[15px] text-muted"><RouterLink :to="`/especializacion/${id}`" class="text-teal underline underline-offset-4">{{ area.name }}</RouterLink>, nivel {{ n }} de {{ PATH_LEVELS }}</p>
      </template>
    </PageHeader>

    <section v-for="b in books" :key="b.book" class="flex flex-col gap-3">
      <h2 class="text-2xl">{{ catalog[b.book]?.title ?? b.book }}<span v-if="b.part" class="text-muted">, {{ b.part === 1 ? 'primera' : 'segunda' }} parte</span></h2>
      <p class="-mt-1 text-muted">{{ catalog[b.book]?.author }}</p>
      <ul v-if="b.chapters.length" class="flex flex-col">
        <li v-for="c in b.chapters" :key="c.number">
          <RouterLink :to="`/libro/${b.book}/${c.number}`" class="group flex gap-3 border-t border-line py-3">
            <IconCircleCheckFilled v-if="done.has(key(b.book, c.number))" :size="22" class="mt-0.5 flex-none text-teal" aria-label="Leído" />
            <IconCircle v-else :size="22" class="mt-0.5 flex-none text-muted" aria-label="Sin leer" />
            <span class="flex min-w-0 flex-col">
              <span class="font-semibold group-hover:text-teal">{{ c.number === 0 ? 'Introducción' : c.number }}. {{ c.title }}</span>
              <span class="text-[15px] text-muted">{{ c.centralIdea }}</span>
            </span>
          </RouterLink>
        </li>
      </ul>
      <p v-else class="soft-box bg-surface text-muted">Este libro está en preparación. Puedes hacer ya la prueba del nivel.</p>
    </section>

    <section class="panel-hl flex flex-col gap-2 p-6">
      <h2 class="text-2xl">Prueba del nivel</h2>
      <p class="max-w-[66ch] text-[17px]">{{ level.challenge }}</p>
    </section>

    <nav class="flex flex-wrap justify-between gap-3 border-t border-line pt-5" aria-label="Niveles">
      <RouterLink v-if="n > 1" :to="`/especializacion/${id}/${n - 1}`" class="btn-ghost">← Nivel {{ n - 1 }}</RouterLink><span v-else></span>
      <RouterLink v-if="n < PATH_LEVELS" :to="`/especializacion/${id}/${n + 1}`" class="btn-primary">Nivel {{ n + 1 }} →</RouterLink>
    </nav>
  </div>
</template>

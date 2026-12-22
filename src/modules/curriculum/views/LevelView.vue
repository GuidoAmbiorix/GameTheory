<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useLive } from '@/modules/shared/composables/useLive'
import { booksProgress, getCurriculum } from '@/db/queries'
import BookTile from '@/modules/library/components/BookTile.vue'
import { PATH_LEVELS } from '@/modules/specialties/paths'
import { chipBg, levelColor, softBg } from '@/modules/shared/colors'

const route = useRoute()
const curriculum = useLive(getCurriculum, null)
const progress = useLive(booksProgress, [])
const level = computed(() => curriculum.value?.levels.find((l) => l.level === Number(route.params.level)))
const info = (slug: string) => progress.value.find((p) => p.book.slug === slug)
</script>

<template>
  <div v-if="level" class="flex flex-col gap-10">
    <header class="flex flex-col gap-4">
      <p class="text-[15px] text-muted"><RouterLink to="/especializacion/estrategia" class="text-teal underline underline-offset-4">Estrategia</RouterLink>, nivel {{ level.level }} de {{ PATH_LEVELS }}</p>
      <h1 class="text-[clamp(28px,5vw,46px)] font-extrabold tracking-tight">{{ level.title }}</h1>
      <p class="lede">{{ level.subtitle }}</p>
      <div class="panel-hl p-6">
        <p class="text-[17px] leading-relaxed">{{ level.intro }}</p>
      </div>
    </header>

    <section class="flex flex-col gap-3">
      <h2 class="text-2xl font-bold">Lo que vas a dominar</h2>
      <ul class="grid gap-2.5 [grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr))]">
        <li v-for="o in level.outcomes" :key="o" class="card flex gap-3 !p-4">
          <span class="mt-2 h-2.5 w-2.5 flex-none rounded-full" :class="chipBg[levelColor(level.level)]"></span>{{ o }}
        </li>
      </ul>
    </section>

    <section class="flex flex-col gap-3">
      <h2 class="text-2xl font-bold">Libros del nivel, en orden</h2>
      <div class="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr))]">
        <BookTile v-for="slug in level.books" :key="slug" :slug="slug" :progress="info(slug)" detailed />
      </div>
    </section>

    <section class="flex flex-col gap-4 rounded-2xl border border-teal/40 bg-surface p-6">
      <span class="eyebrow">Cierre del nivel</span>
      <h2 class="text-2xl font-bold">{{ level.capstone.title }}</h2>
      <p class="max-w-[68ch]">{{ level.capstone.text }}</p>
      <div class="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr))]">
        <div v-for="c in level.capstone.cases" :key="c.title" class="soft-box flex flex-col gap-1.5" :class="softBg[levelColor(level.level)]">
          <b class="font-display">{{ c.title }}</b>
          <p>{{ c.text }}</p>
        </div>
      </div>
    </section>

    <nav class="flex justify-between border-t border-line pt-5">
      <RouterLink v-if="level.level > 1" :to="`/especializacion/estrategia/${level.level - 1}`" class="btn-ghost">← Nivel {{ level.level - 1 }}</RouterLink>
      <span v-else></span>
      <RouterLink v-if="level.level < PATH_LEVELS" :to="`/especializacion/estrategia/${level.level + 1}`" class="btn-primary">Nivel {{ level.level + 1 }} →</RouterLink>
    </nav>
  </div>
</template>

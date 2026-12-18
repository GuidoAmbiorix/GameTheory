<script setup lang="ts">
import { useLive } from '@/modules/shared/composables/useLive'
import { booksProgress, getCurriculum } from '@/db/queries'
import PageHeader from '@/modules/shared/components/PageHeader.vue'
import BookTile from '@/modules/library/components/BookTile.vue'
import { chipBg, levelColor } from '@/modules/shared/colors'

const curriculum = useLive(getCurriculum, null)
const progress = useLive(booksProgress, [])
const info = (slug: string) => progress.value.find((p) => p.book.slug === slug)
</script>

<template>
  <div class="flex flex-col gap-10">
    <PageHeader eyebrow="Mapa de la especialización" :title="curriculum?.title ?? 'Especialización'" :lede="curriculum?.intro" />
    <ol class="flex flex-col">
      <li v-for="l in curriculum?.levels ?? []" :key="l.level" class="relative grid gap-5 pb-10 last:pb-0 [grid-template-columns:56px_1fr]">
        <span class="absolute bottom-0 left-[27px] top-14 w-0.5 bg-line" aria-hidden="true"></span>
        <span class="chip h-14 w-14 text-xl" :class="chipBg[levelColor(l.level)]">{{ l.level }}</span>
        <div class="flex min-w-0 flex-col gap-3">
          <RouterLink :to="`/especializacion/${l.level}`" class="font-display text-2xl font-bold hover:underline">{{ l.title }}</RouterLink>
          <p class="text-muted">{{ l.subtitle }}</p>
          <div class="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr))]">
            <BookTile v-for="slug in l.books" :key="slug" :slug="slug" :progress="info(slug)" />
          </div>
        </div>
      </li>
    </ol>
  </div>
</template>

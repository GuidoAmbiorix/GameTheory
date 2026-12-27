<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { IconCircleCheckFilled, IconCircle } from '@tabler/icons-vue'
import { useLive } from '@/modules/shared/composables/useLive'
import { key, listChapters, readSet } from '@/db/queries'
import { db } from '@/db/database'
import { specialtyOf } from '@/modules/specialties/specialties'
import ProgressBar from '@/modules/shared/components/ProgressBar.vue'
import RetiredBook from '../components/RetiredBook.vue'
import { catalog } from '@/content/catalog'

const route = useRoute()
const slug = computed(() => String(route.params.slug))
const book = useLive(() => db.books.get(slug.value), undefined, () => slug.value)
const chapters = useLive(() => listChapters(slug.value), [], () => slug.value)
const byLevels = computed(() => !!specialtyOf(slug.value)?.applied?.includes(slug.value))
const done = useLive(readSet, new Set<string>())
const read = computed(() => chapters.value.filter((c) => done.value.has(key(slug.value, c.number))).length)
const pct = computed(() => (chapters.value.length ? Math.round((read.value / chapters.value.length) * 100) : 0))
const firstUnread = computed(() => chapters.value.find((c) => !done.value.has(key(slug.value, c.number))))
</script>

<template>
  <div v-if="book" class="flex flex-col gap-10">
    <header class="flex flex-col gap-4">
      <RouterLink v-if="specialtyOf(slug)" :to="`/especializacion/${specialtyOf(slug)?.id}`" class="self-start text-[15px] text-teal underline underline-offset-4">{{ specialtyOf(slug)?.name }}</RouterLink>
      <h1 class="text-[clamp(28px,5vw,46px)] font-extrabold tracking-tight">{{ book.title }}</h1>
      <p class="text-lg text-muted">{{ book.titleEs }} · {{ book.author }}<template v-if="book.year"> · {{ book.year }}</template></p>
      <p v-if="book.sourceNote" class="soft-box bg-gold-soft"><b>Nota sobre la fuente:</b> {{ book.sourceNote }}</p>
      <p class="lede !text-ink">{{ book.intro }}</p>
      <div class="panel-hl p-6">
        <span class="font-mono text-[12.5px]  opacity-70">Por qué está en la especialización</span>
        <p class="mt-2 text-[17px]">{{ book.whyItMatters }}</p>
      </div>
      <div class="flex flex-wrap items-center gap-4">
        <div class="min-w-[220px] flex-1"><ProgressBar :pct="pct" /></div>
        <span class="font-mono text-sm">{{ read }}/{{ chapters.length }} {{ byLevels ? 'niveles' : 'capítulos' }} · {{ pct }}%</span>
        <RouterLink v-if="firstUnread" :to="`/libro/${slug}/${firstUnread.number}`" class="btn-primary">
          {{ read ? 'Continuar' : 'Empezar' }}: {{ byLevels ? 'nivel' : 'cap.' }} {{ firstUnread.number }}
        </RouterLink>
      </div>
    </header>

    <section class="flex flex-col gap-2">
      <h2 class="text-2xl font-bold">{{ byLevels ? 'Niveles' : 'Capítulos' }}</h2>
      <RouterLink
        v-for="c in chapters"
        :key="c.number"
        :to="`/libro/${slug}/${c.number}`"
        class="card flex items-start gap-4 !p-4 transition hover:border-teal"
      >
        <span class="mt-0.5" :class="done.has(key(slug, c.number)) ? 'text-teal' : 'text-line'">
          <IconCircleCheckFilled v-if="done.has(key(slug, c.number))" :size="24" />
          <IconCircle v-else :size="24" />
        </span>
        <div class="flex min-w-0 flex-col gap-1">
          <span class="font-mono text-xs text-muted">{{ c.number === 0 ? 'Introducción' : `${byLevels ? 'Nivel' : 'Capítulo'} ${c.number}` }}</span>
          <span class="font-display font-bold">{{ c.title }}</span>
          <span class="text-[15px] text-muted">{{ c.centralIdea }}</span>
        </div>
      </RouterLink>
    </section>
  </div>
  <RetiredBook v-else-if="!catalog[slug]" :slug="slug" />
</template>

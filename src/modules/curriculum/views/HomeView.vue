<script setup lang="ts">
import { computed } from 'vue'
import { IconArrowRight } from '@tabler/icons-vue'
import { useLive } from '@/modules/shared/composables/useLive'
import { booksProgress, getCurriculum, nextToRead } from '@/db/queries'
import { db } from '@/db/database'
import ProgressBar from '@/modules/shared/components/ProgressBar.vue'
import { chipBg, levelColor } from '@/modules/shared/colors'

const curriculum = useLive(getCurriculum, null)
const progress = useLive(booksProgress, [])
const next = useLive(nextToRead, null)
const counts = useLive(
  async () => ({ concepts: await db.concepts.count(), exercises: await db.exercises.count(), notes: await db.notes.count() }),
  { concepts: 0, exercises: 0, notes: 0 },
)

const totals = computed(() => {
  const read = progress.value.reduce((a, p) => a + p.read, 0)
  const total = progress.value.reduce((a, p) => a + p.total, 0)
  return { read, total, pct: total ? Math.round((read / total) * 100) : 0 }
})
function levelPct(books: string[]) {
  const ps = progress.value.filter((p) => books.includes(p.book.slug))
  const total = ps.reduce((a, p) => a + p.total, 0)
  return total ? Math.round((ps.reduce((a, p) => a + p.read, 0) / total) * 100) : 0
}
const available = (books: string[]) => progress.value.filter((p) => books.includes(p.book.slug)).length
</script>

<template>
  <div class="flex flex-col gap-12">
    <header class="flex flex-col gap-4">
      <span class="eyebrow">Tu especialización</span>
      <h1 class="text-[clamp(30px,5.6vw,52px)] font-extrabold tracking-tight">Game Theory</h1>
      <p class="lede">{{ curriculum?.intro }}</p>
    </header>

    <section class="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(200px,1fr))]">
      <div class="card flex flex-col gap-2">
        <span class="eyebrow">Avance total</span>
        <span class="font-display text-3xl font-extrabold tabular-nums">{{ totals.pct }}%</span>
        <ProgressBar :pct="totals.pct" />
        <span class="text-sm text-muted">{{ totals.read }} de {{ totals.total }} capítulos leídos</span>
      </div>
      <div class="card flex flex-col gap-1">
        <span class="eyebrow">Libros disponibles</span>
        <span class="font-display text-3xl font-extrabold">{{ progress.length }}</span>
        <span class="text-sm text-muted">de 12 en la especialización</span>
      </div>
      <div class="card flex flex-col gap-1">
        <span class="eyebrow">Conceptos</span>
        <span class="font-display text-3xl font-extrabold">{{ counts.concepts }}</span>
        <span class="text-sm text-muted">en el glosario enlazado</span>
      </div>
      <div class="card flex flex-col gap-1">
        <span class="eyebrow">Ejercicios resueltos</span>
        <span class="font-display text-3xl font-extrabold">{{ counts.exercises }}</span>
        <span class="text-sm text-muted">{{ counts.notes }} notas tuyas</span>
      </div>
    </section>

    <section v-if="next" class="rounded-2xl bg-ink p-7 text-bg">
      <span class="font-mono text-[12.5px] uppercase tracking-[0.1em] opacity-70">Seguir leyendo</span>
      <h2 class="mt-2 text-2xl font-bold">{{ next.chapter.title }}</h2>
      <p class="mt-1 opacity-80">{{ next.book.title }} · Capítulo {{ next.chapter.number }}</p>
      <p class="mt-3 max-w-[66ch] text-[17px] opacity-90">{{ next.chapter.centralIdea }}</p>
      <RouterLink :to="`/libro/${next.book.slug}/${next.chapter.number}`" class="btn mt-5 bg-bg text-ink">
        Continuar <IconArrowRight :size="18" />
      </RouterLink>
    </section>

    <section class="flex flex-col gap-4">
      <h2 class="text-2xl font-bold">Los {{ curriculum?.levels.length }} niveles</h2>
      <RouterLink
        v-for="l in curriculum?.levels ?? []"
        :key="l.level"
        :to="`/especializacion/${l.level}`"
        class="card flex items-center gap-5 transition hover:border-violet"
      >
        <span class="chip" :class="chipBg[levelColor(l.level)]">{{ l.level }}</span>
        <div class="flex min-w-0 flex-1 flex-col gap-1.5">
          <span class="font-display text-[17px] font-bold">{{ l.title }}</span>
          <span class="text-[15px] text-muted">{{ l.subtitle }} · {{ available(l.books) }} de {{ l.books.length }} libros</span>
          <ProgressBar :pct="levelPct(l.books)" :color="chipBg[levelColor(l.level)]" />
        </div>
        <span class="font-mono text-sm tabular-nums">{{ levelPct(l.books) }}%</span>
      </RouterLink>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { IconBookmark, IconBookmarkFilled, IconCircle, IconCircleCheckFilled } from '@tabler/icons-vue'
import { useLive } from '@/modules/shared/composables/useLive'
import { db } from '@/db/database'
import { getChapter, listChapters, toggleBookmark, toggleRead } from '@/db/queries'
import IdeaCard from '@/modules/shared/components/IdeaCard.vue'
import DiagramView from '@/modules/shared/components/DiagramView.vue'
import ExerciseItem from '@/modules/exercises/components/ExerciseItem.vue'
import ChapterNotes from '@/modules/notes/components/ChapterNotes.vue'
import { colorAt } from '@/modules/shared/colors'

const route = useRoute()
const slug = computed(() => String(route.params.slug))
const n = computed(() => Number(route.params.chapter))
const deps = () => [slug.value, n.value]

const book = useLive(() => db.books.get(slug.value), undefined, deps)
const chapter = useLive(() => getChapter(slug.value, n.value), undefined, deps)
const chapters = useLive(() => listChapters(slug.value), [], deps)
const isRead = useLive(async () => !!(await db.progress.get([slug.value, n.value])), false, deps)
const bookmarked = useLive(async () => !!(await db.bookmarks.where('route').equals(route.path).first()), false, () => route.path)
const terms = useLive(async () => (chapter.value ? (await db.concepts.bulkGet(chapter.value.keyTerms)).filter((c) => !!c) : []), [], () => chapter.value)

const idx = computed(() => chapters.value.findIndex((c) => c.number === n.value))
const prev = computed(() => (idx.value > 0 ? chapters.value[idx.value - 1] : undefined))
const next = computed(() => (idx.value >= 0 && idx.value < chapters.value.length - 1 ? chapters.value[idx.value + 1] : undefined))
const label = (num: number) => (num === 0 ? 'Introducción' : `Capítulo ${num}`)

function bookmark() {
  if (chapter.value && book.value) toggleBookmark(route.path, `${book.value.title} · ${label(n.value)}: ${chapter.value.title}`)
}
</script>

<template>
  <article v-if="chapter && book" class="flex flex-col gap-12">
    <header class="flex flex-col gap-4">
      <RouterLink :to="`/libro/${slug}`" class="eyebrow hover:underline">{{ book.title }} · {{ label(chapter.number) }}</RouterLink>
      <h1 class="text-[clamp(28px,5vw,48px)] font-extrabold tracking-tight">{{ chapter.title }}</h1>
      <p class="lede">{{ chapter.lede }}</p>
      <div class="flex flex-col gap-2.5 rounded-2xl bg-ink p-7 text-bg">
        <span class="font-mono text-[12.5px] uppercase tracking-[0.1em] opacity-70">La idea central</span>
        <p class="font-display text-[clamp(19px,2.8vw,26px)] font-bold leading-snug">{{ chapter.centralIdea }}</p>
        <small v-if="chapter.centralNote" class="text-[15px] opacity-85">{{ chapter.centralNote }}</small>
      </div>
      <div class="flex flex-wrap gap-2.5">
        <button class="btn" :class="isRead ? 'bg-teal text-white' : 'btn-ghost'" :aria-pressed="isRead" @click="toggleRead(slug, n, !isRead)">
          <IconCircleCheckFilled v-if="isRead" :size="18" /><IconCircle v-else :size="18" />
          {{ isRead ? 'Leído' : 'Marcar como leído' }}
        </button>
        <button class="btn-ghost" :aria-pressed="bookmarked" @click="bookmark">
          <IconBookmarkFilled v-if="bookmarked" :size="18" class="text-gold" /><IconBookmark v-else :size="18" />
          {{ bookmarked ? 'Con marcador' : 'Agregar marcador' }}
        </button>
      </div>
    </header>

    <section v-if="chapter.simple.length" class="flex flex-col gap-4">
      <h2 class="text-2xl font-bold">En palabras simples</h2>
      <div class="card flex flex-col gap-3.5">
        <p v-for="(p, i) in chapter.simple" :key="i">{{ p }}</p>
      </div>
    </section>

    <section v-if="chapter.rules.length" class="grid gap-3" :class="chapter.rules.length > 2 ? '[grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr))]' : ''">
      <div v-for="r in chapter.rules" :key="r.label + r.text" class="flex flex-col gap-1.5 rounded-2xl border-[3px] border-ink bg-surface px-6 py-5">
        <span class="eyebrow !text-red">{{ r.label }}</span>
        <p class="font-display font-bold leading-snug" :class="chapter.rules.length > 2 ? 'text-[17px]' : 'text-[clamp(17px,2.4vw,22px)]'">{{ r.text }}</p>
        <span v-if="r.note" class="text-[14px] text-muted">{{ r.note }}</span>
      </div>
    </section>

    <section class="flex flex-col gap-4">
      <h2 class="text-2xl font-bold">Las ideas del capítulo, una por una</h2>
      <div class="flex flex-col gap-5">
        <IdeaCard v-for="(idea, i) in chapter.ideas" :key="i" :idea="idea" :index="i" />
      </div>
    </section>

    <section v-if="chapter.case" class="flex flex-col gap-4">
      <span class="eyebrow">Caso de estudio del capítulo</span>
      <h2 class="text-2xl font-bold">{{ chapter.case.title }}</h2>
      <div class="card flex flex-col gap-4">
        <p>{{ chapter.case.setup }}</p>
        <DiagramView v-if="chapter.case.diagram" :diagram="chapter.case.diagram" />
        <ol v-if="chapter.case.steps.length" class="flex list-none flex-col gap-2 p-0">
          <li v-for="(s, i) in chapter.case.steps" :key="i" class="grid gap-2.5 [grid-template-columns:28px_1fr]">
            <span class="grid h-[26px] w-[26px] place-items-center rounded-full bg-ink font-mono text-xs font-bold text-bg">{{ i + 1 }}</span>
            <span>{{ s }}</span>
          </li>
        </ol>
        <div class="soft-box bg-teal-soft"><b class="mb-1 block font-mono text-[11.5px] uppercase tracking-wider">Solución</b>{{ chapter.case.solution }}</div>
        <p v-if="chapter.case.life" class="border-t border-dashed border-line pt-2.5 text-[15px] text-muted"><b class="text-ink">En tu vida:</b> {{ chapter.case.life }}</p>
      </div>
    </section>

    <section v-if="chapter.leaderChecks.length" class="flex flex-col gap-4">
      <h2 class="text-2xl font-bold">Cómo aplicarlo como líder</h2>
      <div class="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr))]">
        <div v-for="c in chapter.leaderChecks" :key="c.title" class="card flex flex-col gap-1 !p-4">
          <b class="font-display text-[15px]">{{ c.title }}</b>
          <p class="text-[15px] text-muted">{{ c.text }}</p>
        </div>
      </div>
    </section>

    <section v-if="chapter.morals.length" class="flex flex-col gap-4">
      <h2 class="text-2xl font-bold">Las lecciones, en una frase cada una</h2>
      <div class="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr))]">
        <div v-for="(m, i) in chapter.morals" :key="m.title" class="card flex flex-col gap-1 border-l-[6px] !p-4" :class="`border-l-${colorAt(i)}`">
          <h3 class="text-base font-bold">{{ m.title }}</h3>
          <p class="text-[15px] text-muted">{{ m.text }}</p>
        </div>
      </div>
    </section>

    <section v-if="terms.length" class="flex flex-col gap-4">
      <h2 class="text-2xl font-bold">Palabras clave</h2>
      <div class="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr))]">
        <RouterLink v-for="t in terms" :key="t!.slug" :to="`/concepto/${t!.slug}`" class="card flex flex-col gap-1 !p-4 transition hover:border-violet">
          <b class="font-display text-[15px]">{{ t!.term }}<span v-if="t!.english" class="font-body font-normal text-muted"> ({{ t!.english }})</span></b>
          <p class="text-[15px] text-muted">{{ t!.definition }}</p>
        </RouterLink>
      </div>
    </section>

    <section v-if="chapter.exercises.length" class="flex flex-col gap-4">
      <h2 class="text-2xl font-bold">Ejercicios resueltos</h2>
      <ExerciseItem v-for="(e, i) in chapter.exercises" :key="e.id" :exercise="e" :index="i" />
    </section>

    <section class="flex flex-col gap-4">
      <h2 class="text-2xl font-bold">Tus notas</h2>
      <ChapterNotes :book-slug="slug" :chapter="n" />
    </section>

    <nav class="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5" aria-label="Navegación entre capítulos">
      <RouterLink v-if="prev" :to="`/libro/${slug}/${prev.number}`" class="btn-ghost">← {{ label(prev.number) }}</RouterLink>
      <span v-else></span>
      <RouterLink v-if="next" :to="`/libro/${slug}/${next.number}`" class="btn-primary" @click="!isRead && toggleRead(slug, n, true)">
        {{ label(next.number) }}: {{ next.title }} →
      </RouterLink>
      <RouterLink v-else :to="`/libro/${slug}`" class="btn-primary">Volver al libro</RouterLink>
    </nav>
  </article>
  <p v-else class="text-muted">Cargando capítulo…</p>
</template>

<style scoped>
.border-l-red { border-left-color: rgb(var(--gt-red)); }
.border-l-teal { border-left-color: rgb(var(--gt-teal)); }
.border-l-gold { border-left-color: rgb(var(--gt-gold)); }
.border-l-violet { border-left-color: rgb(var(--gt-violet)); }
</style>

<script setup lang="ts">
import { computed } from 'vue'
import PageHeader from '@/modules/shared/components/PageHeader.vue'
import NovelScene from '../components/NovelScene.vue'
import { artOf } from '../comicArt'
import { courses } from '../courses'
import { talkLevels } from '../talks'
import { useCourse } from '../useCourse'

// Tres puertas y nada más: cada una lleva directo a lo que sigue. Las listas viven en su propia página.
const { id, course, missing, state } = useCourse()
const novel = computed(() => {
  const books = course.value?.novel?.books ?? []
  const next = state.value?.nextNovel
  return { next, book: books.find((b) => b.chapters.some((c) => c.id === next?.id)) ?? books[books.length - 1] }
})
const chapter = computed(() => course.value?.comic?.chapters.find((c) => c.id === state.value?.nextChapter?.id))
const still = computed(() => {
  for (const c of [chapter.value, ...(course.value?.comic?.chapters ?? [])]) for (const p of c?.panels ?? []) {
    const s = artOf(course.value!.comic!.id, c!.n, p.art).still
    if (s) return s
  }
  return undefined
})
const rei = artOf('rei', 1, 'rei-sonrie').still
const list = computed(() => `/idiomas/${id.value}/capitulos`)
</script>

<template>
  <div v-if="course && state" class="flex flex-col gap-4">
    <h1 class="text-[30px] font-bold">{{ course.name }}</h1>

    <RouterLink v-if="novel.book" :to="novel.next?.to ?? list" class="door h-[270px]">
      <NovelScene :scene="novel.book.scene" class="absolute inset-0 h-full" />
      <span class="label"><span class="name">Leer la novela</span><span class="what">{{ novel.next?.title ?? 'Todo leído' }}</span></span>
    </RouterLink>
    <div class="grid grid-cols-2 gap-4">
      <RouterLink v-if="talkLevels(id).length" :to="`/idiomas/${id}/hablar`" class="door h-[190px]">
        <img v-if="rei" :src="rei" alt="" class="absolute inset-0 h-full w-full object-cover object-top" />
        <span class="label"><span class="name">Hablar con Rei</span><span class="what">{{ state.nextClass?.title ?? 'Sin parar' }}</span></span>
      </RouterLink>
      <RouterLink v-if="course.comic" :to="state.nextChapter?.to ?? list" class="door h-[190px]">
        <img v-if="still" :src="still" alt="" class="absolute inset-0 h-full w-full object-cover" />
        <span class="label"><span class="name">Leer el manhwa</span><span class="what">{{ state.nextChapter?.title ?? 'Todo leído' }}</span></span>
      </RouterLink>
    </div>

    <nav class="flex justify-between gap-2 text-[15px]" aria-label="Más de este idioma">
      <RouterLink :to="list" class="more">Capítulos</RouterLink>
      <RouterLink v-if="course.novel" :to="`/idiomas/${id}/diccionario`" class="more">Diccionario</RouterLink>
      <RouterLink :to="{ path: '/calendario', query: { plan: `idioma:${id}` } }" class="more">Horario</RouterLink>
      <RouterLink v-if="courses.length > 1" to="/especializacion/idiomas" class="more">Idiomas</RouterLink>
    </nav>
  </div>
  <div v-else-if="missing" class="flex flex-col items-start gap-4"><PageHeader title="Ese idioma no está disponible" /><RouterLink to="/especializacion/idiomas" class="btn-ghost">Ver los idiomas</RouterLink></div>
  <p v-else class="text-muted">Abriendo el curso…</p>
</template>

<style scoped>
.door { @apply relative block overflow-hidden rounded-xl bg-[#0b0a0e] text-[#f5efe3]; }
.door:focus-visible { outline: 3px solid rgb(var(--gt-teal)); outline-offset: 2px; }
.label { @apply absolute inset-x-0 bottom-0 flex flex-col px-4 pb-3 pt-14; background: linear-gradient(transparent, rgb(8 7 10 / 0.92) 62%); }
.name { @apply font-display text-[21px] font-semibold leading-tight; }
.what { @apply text-[15px] leading-snug text-[#cfc6b6]; }
.more { @apply grid min-h-11 place-items-center px-1 text-teal underline underline-offset-4; }
</style>

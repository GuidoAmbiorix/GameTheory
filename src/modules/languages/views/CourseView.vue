<script setup lang="ts">
import { computed } from 'vue'
import PageHeader from '@/modules/shared/components/PageHeader.vue'
import { talkLevels } from '../talks'
import { useCourse } from '../useCourse'

const { id, course, missing, state } = useCourse()
const arcs = computed(() => {
  const list = course.value?.comic?.chapters ?? []
  return [...new Set(list.map((x) => x.arc))].map((title) => ({ title, list: list.filter((x) => x.arc === title) }))
})
const worlds = computed(() => [...new Set(course.value?.novel?.books.map((b) => b.world))])
const nextNovel = computed(() => course.value?.novel?.books.flatMap((b) => b.chapters).find((x) => !state.value?.done.has(x.id)))
const nextChapter = computed(() => course.value?.comic?.chapters.find((x) => !state.value?.done.has(x.id)))
</script>

<template>
  <div v-if="course && state" class="flex flex-col gap-10">
    <PageHeader :title="course.name" :lede="course.intro">
      <RouterLink to="/especializacion/idiomas" class="text-[15px] text-teal underline underline-offset-4">Cambiar de idioma</RouterLink>
    </PageHeader>

    <section v-if="talkLevels(id).length" class="panel-hl flex flex-col items-start gap-3 p-6" aria-labelledby="hablar">
      <h2 id="hablar" class="text-[26px]">Hablar</h2>
      <p>Diez clases desde cero con Rei: escuchas, repites y conversan. También puedes hablar sin parar, y se acuerda de lo que te costó.</p>
      <RouterLink :to="`/idiomas/${id}/hablar`" class="btn-primary">{{ state.nextClass ? `Hablar con Rei: ${state.nextClass.title}` : 'Hablar con Rei' }}</RouterLink>
    </section>

    <section v-if="course.novel" class="flex flex-col gap-3" aria-labelledby="novela">
      <h2 id="novela" class="text-[26px]">Novela: el Japón de las palabras</h2>
      <p class="text-muted">Novelas cortas en un Japón donde las palabras son hechizos. Cuando una palabra ya es tuya, pierde la traducción.</p>
      <div class="flex flex-wrap gap-3">
        <RouterLink v-if="nextNovel" :to="`/idiomas/${id}/novela/${nextNovel.id}`" class="btn-primary">{{ nextNovel.id === 'novela-1-1' ? 'Empezar a leer' : `Seguir leyendo: ${nextNovel.title}` }}</RouterLink>
        <RouterLink :to="`/idiomas/${id}/diccionario`" class="btn-ghost">Tu diccionario</RouterLink>
      </div>
      <template v-for="w in worlds" :key="w">
      <h3 class="pt-3 text-xl">{{ w }}</h3>
      <details v-for="b in course.novel.books.filter((x) => x.world === w)" :key="b.n" class="card !p-0" :open="b.n === (nextNovel?.novel ?? 1)">
        <summary class="flex min-h-14 cursor-pointer items-center justify-between gap-3 px-5 py-3"><span class="font-display text-xl font-semibold">{{ b.n }}. {{ b.title }}</span><span class="shrink-0 text-muted">{{ b.chapters.filter((x) => state!.done.has(x.id)).length }} de {{ b.chapters.length }}</span></summary>
        <ol class="px-5 pb-4">
          <li v-for="x in b.chapters" :key="x.id"><RouterLink :to="`/idiomas/${id}/novela/${x.id}`" class="flex min-h-12 items-baseline gap-3 border-t border-line py-2.5 hover:text-teal"><span class="font-semibold">{{ x.title }}</span><span v-if="state.done.has(x.id)" class="ml-auto text-muted">leído</span></RouterLink></li>
        </ol>
      </details>
      </template>
    </section>

    <section v-if="course.comic" class="flex flex-col gap-3" aria-labelledby="manhwa">
      <h2 id="manhwa" class="text-[26px]">{{ course.comic.title }}</h2>
      <p class="text-muted">Un manhwa que se lee desde cero. Rei perdió todas sus palabras: las recuperas con él, dentro de la historia.</p>
      <RouterLink v-if="nextChapter" :to="`/idiomas/${id}/manhwa/${nextChapter.id}`" class="btn-primary self-start">{{ nextChapter.n === 1 ? 'Empezar' : 'Seguir' }}: capítulo {{ nextChapter.n }}, {{ nextChapter.title }}</RouterLink>
      <details v-for="(a, i) in arcs" :key="a.title" class="card !p-0" :open="a.title === (nextChapter?.arc ?? arcs[0].title)">
        <summary class="flex min-h-14 cursor-pointer items-center justify-between gap-3 px-5 py-3"><span class="font-display text-xl font-semibold">{{ i + 1 }}. {{ a.title }}</span><span class="text-muted">{{ a.list.filter((x) => state!.done.has(x.id)).length }} de {{ a.list.length }}</span></summary>
        <ol class="grid gap-x-6 px-5 pb-4 md:grid-cols-2">
          <li v-for="x in a.list" :key="x.id">
            <RouterLink :to="`/idiomas/${id}/manhwa/${x.id}`" class="flex min-h-12 items-baseline gap-3 border-t border-line py-2.5 hover:text-teal">
              <span class="w-8 text-right text-muted">{{ x.n }}</span><span class="font-semibold">{{ x.title }}</span><span v-if="state.done.has(x.id)" class="ml-auto text-muted">leído</span>
            </RouterLink>
          </li>
        </ol>
      </details>
    </section>

    <RouterLink :to="{ path: '/calendario', query: { plan: `idioma:${id}` } }" class="self-start text-teal underline underline-offset-4">Ponerle fechas y horario</RouterLink>
  </div>
  <div v-else-if="missing" class="flex flex-col items-start gap-4"><PageHeader title="Ese idioma no está disponible" /><RouterLink to="/especializacion/idiomas" class="btn-ghost">Ver los idiomas</RouterLink></div>
  <p v-else class="text-muted">Abriendo el curso…</p>
</template>

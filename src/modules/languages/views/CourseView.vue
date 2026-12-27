<script setup lang="ts">
import { computed } from 'vue'
import { IconCircle, IconCircleCheckFilled } from '@tabler/icons-vue'
import PageHeader from '@/modules/shared/components/PageHeader.vue'
import VoiceNote from '../components/VoiceNote.vue'
import { talkLevels } from '../talks'
import { useCourse } from '../useCourse'

const { id, course, missing, state } = useCourse()
const kinds = { escena: 'Escena', patron: 'Patrón', historia: 'Historia' }
const pending = computed(() => (state.value ? state.value.due + state.value.fresh : 0))
const arcs = computed(() => {
  const list = course.value?.comic?.chapters ?? []
  return [...new Set(list.map((x) => x.arc))].map((title) => ({ title, list: list.filter((x) => x.arc === title) }))
})
const nextChapter = computed(() => course.value?.comic?.chapters.find((x) => !state.value?.done.has(x.id)))
const openLevel = computed(() => (state.value?.next?.level ?? 1) - 1)
</script>

<template>
  <div v-if="course && state" class="flex flex-col gap-10">
    <PageHeader :title="course.name" :lede="course.intro">
      <RouterLink to="/especializacion/idiomas" class="text-[15px] text-teal underline underline-offset-4">Cambiar de idioma</RouterLink>
    </PageHeader>
    <VoiceNote :course="course" />

    <section class="flex flex-col gap-3" aria-labelledby="hoy">
      <h2 id="hoy" class="text-[26px]">Para hoy</h2>
      <div class="grid gap-3 md:grid-cols-3">
        <RouterLink :to="state.next ? `/idiomas/${id}/leccion/${state.next.id}` : `/idiomas/${id}/juegos`" class="panel-hl flex flex-col gap-1 p-5 hover:border-teal">
          <span class="text-muted">{{ state.next ? `Lección del nivel ${state.next.level}` : 'Curso completo' }}</span>
          <span class="font-display text-xl font-semibold">{{ state.next?.title ?? 'Sigue jugando para no olvidar' }}</span>
        </RouterLink>
        <RouterLink :to="`/idiomas/${id}/tarjetas`" class="card flex flex-col gap-1 !p-5 hover:border-teal">
          <span class="text-muted">Repaso</span>
          <span class="font-display text-xl font-semibold">{{ pending ? `${pending} tarjetas` : 'Al día' }}</span>
          <span v-if="pending" class="text-[15px] text-muted">{{ state.due }} de repaso y {{ state.fresh }} nuevas</span>
        </RouterLink>
        <RouterLink :to="`/idiomas/${id}/juegos`" class="card flex flex-col gap-1 !p-5 hover:border-teal">
          <span class="text-muted">Juegos</span><span class="font-display text-xl font-semibold">Echa una partida</span>
        </RouterLink>
      </div>
      <p class="flex flex-wrap gap-x-6 gap-y-1">
        <RouterLink v-if="course.letters.length" :to="`/idiomas/${id}/letras`" class="text-teal underline underline-offset-4">Ver todas las letras</RouterLink>
        <RouterLink :to="{ path: '/calendario', query: { plan: `idioma:${id}` } }" class="text-teal underline underline-offset-4">Ponerle fechas y horario</RouterLink>
      </p>
    </section>

    <section v-if="talkLevels(id).length" class="panel-hl flex flex-col items-start gap-3 p-6" aria-labelledby="hablar">
      <h2 id="hablar" class="text-[26px]">Hablar</h2>
      <p>Una clase de diez minutos con Rei: te habla, le contestas en voz alta y te corrige. Se acuerda de lo que le cuentas y de lo que te costó.</p>
      <RouterLink :to="`/idiomas/${id}/hablar`" class="btn-primary">Hablar con Rei</RouterLink>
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

    <section class="flex flex-col gap-3">
      <h2 class="text-[26px]">La ruta</h2>
      <details v-for="(l, i) in course.levels" :key="i" class="card !p-0" :open="i === openLevel">
        <summary class="flex cursor-pointer items-baseline gap-4 p-4 sm:p-5">
          <span class="w-6 flex-none tabular-nums text-teal">{{ i + 1 }}</span>
          <span class="flex min-w-0 flex-1 flex-col"><span class="font-display text-xl font-semibold">{{ l.title }}</span><span class="text-[15.5px] text-muted">{{ l.goal }}</span></span>
          <span class="flex-none tabular-nums text-muted">{{ l.lessons.filter((x) => state!.done.has(x.id)).length }}/{{ l.lessons.length }}</span>
        </summary>
        <ul class="flex flex-col px-4 pb-4 sm:px-5">
          <li v-for="x in l.lessons" :key="x.id">
            <RouterLink :to="`/idiomas/${id}/leccion/${x.id}`" class="group flex gap-3 border-t border-line py-3">
              <IconCircleCheckFilled v-if="state.done.has(x.id)" :size="22" class="mt-0.5 flex-none text-teal" aria-label="Hecha" />
              <IconCircle v-else :size="22" class="mt-0.5 flex-none text-muted" aria-label="Sin hacer" />
              <span class="flex min-w-0 flex-1 flex-col"><span class="font-semibold group-hover:text-teal">{{ x.title }}</span><span class="text-[15px] text-muted">{{ x.can }}</span></span>
              <span class="flex-none text-[14px] text-muted">{{ kinds[x.kind] }}</span>
            </RouterLink>
          </li>
        </ul>
        <p class="border-t border-line bg-teal-soft px-4 py-3 sm:px-5"><b>Prueba del nivel.</b> {{ l.challenge }}</p>
      </details>
    </section>
  </div>
  <div v-else-if="missing" class="flex flex-col items-start gap-4"><PageHeader title="Ese idioma no está disponible" /><RouterLink to="/especializacion/idiomas" class="btn-ghost">Ver los idiomas</RouterLink></div>
  <p v-else class="text-muted">Abriendo el curso…</p>
</template>

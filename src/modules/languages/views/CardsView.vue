<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { db } from '@/db/database'
import { dayOf } from '@/modules/shared/day'
import SayButton from '../components/SayButton.vue'
import VoiceNote from '../components/VoiceNote.vue'
import { lessonsDone, saveGrade } from '../courses'
import { cardsOf, dueCards, type Card, type Grade } from '../srs'
import { speak } from '../speak'
import { useCourse } from '../useCourse'

const { id, course, missing } = useCourse()
const queue = ref<Card[] | null>(null)
const total = ref(0)
const seen = ref(0)
const shown = ref(false)
const busy = ref(false)
const card = computed(() => queue.value?.[0])

// La tanda se arma al entrar: así no cambia mientras respondes.
async function start() {
  const c = course.value
  if (!c) return
  const [done, rows] = await Promise.all([lessonsDone(c.id), db.reviews.toArray()])
  const { due, fresh } = dueCards(cardsOf(c, done), rows, dayOf(new Date()))
  queue.value = [...due, ...fresh]
  total.value = queue.value.length
  seen.value = 0
  shown.value = false
}
watch(course, start, { immediate: true })

function reveal() {
  shown.value = true
  if (card.value) speak(card.value.t, course.value!.voice)
}
async function answer(g: Grade) {
  if (!card.value || busy.value) return
  busy.value = true
  const c = card.value
  await saveGrade(c, g)
  // Lo que no salió vuelve al final de la tanda.
  queue.value = [...queue.value!.slice(1), ...(g === 'no' ? [c] : [])]
  if (g !== 'no') seen.value++
  shown.value = false
  busy.value = false
}
</script>

<template>
  <div v-if="course" class="mx-auto flex w-full max-w-[620px] flex-col gap-6">
    <header class="flex flex-col gap-2">
      <RouterLink :to="`/idiomas/${id}`" class="self-start text-[15px] text-teal underline underline-offset-4">{{ course.name }}</RouterLink>
      <h1 class="text-[clamp(28px,5vw,42px)]">Repaso</h1>
    </header>
    <VoiceNote :course="course" />
    <template v-if="card">
      <p class="tabular-nums text-muted">{{ seen }} de {{ total }}</p>
      <div class="card flex min-h-[270px] flex-col items-center justify-center gap-3 !p-6 text-center">
        <template v-if="card.type === 'letra'">
          <p class="text-muted">¿Cómo suena?</p>
          <p class="text-[72px] leading-tight" :lang="course.voice">{{ card.t }}</p>
          <template v-if="shown"><p class="text-3xl font-semibold text-teal">{{ card.r }}</p><p>{{ card.es }}</p></template>
        </template>
        <template v-else>
          <p class="text-muted">Dilo en {{ course.name.toLowerCase() }}</p>
          <p class="text-2xl font-semibold">{{ card.es }}</p>
          <template v-if="shown"><p class="text-3xl text-teal" :lang="course.voice">{{ card.t }}</p><p class="text-lg text-muted">{{ card.r }}</p></template>
        </template>
        <SayButton v-if="shown" :text="card.t" :lang="course.voice" label="Oír" />
      </div>
      <button v-if="!shown" type="button" class="btn-primary justify-center !py-3" @click="reveal">Ya lo pensé, mostrar</button>
      <div v-else class="grid grid-cols-3 gap-2">
        <button type="button" class="btn-ghost justify-center !py-3" :disabled="busy" @click="answer('no')">No salió</button>
        <button type="button" class="btn-primary justify-center !py-3" :disabled="busy" @click="answer('bien')">Bien</button>
        <button type="button" class="btn-ghost justify-center !py-3" :disabled="busy" @click="answer('facil')">Fácil</button>
      </div>
    </template>
    <section v-else-if="queue" class="panel-hl flex flex-col items-start gap-4 p-6">
      <h2 class="text-2xl">{{ total ? 'Repaso terminado' : 'Estás al día' }}</h2>
      <p>Las tarjetas vuelven cuando estés a punto de olvidarlas. Las frases nuevas salen de las lecciones que terminas.</p>
      <div class="flex flex-wrap gap-2"><RouterLink :to="`/idiomas/${id}/juegos`" class="btn-primary">Jugar una partida</RouterLink><RouterLink :to="`/idiomas/${id}`" class="btn-ghost">Volver al curso</RouterLink></div>
    </section>
  </div>
  <p v-else class="text-muted">{{ missing ? 'Ese idioma no está disponible.' : 'Preparando tus tarjetas…' }}</p>
</template>

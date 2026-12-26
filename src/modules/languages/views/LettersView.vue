<script setup lang="ts">
import { ref } from 'vue'
import { db } from '@/db/database'
import { useLive } from '@/modules/shared/composables/useLive'
import PageHeader from '@/modules/shared/components/PageHeader.vue'
import VoiceNote from '../components/VoiceNote.vue'
import type { Letter } from '../course'
import { speak } from '../speak'
import { useCourse } from '../useCourse'

const { id, course, missing } = useCourse()
const known = useLive(async () => new Set((await db.reviews.toArray()).filter((r) => r.box >= 2).map((r) => r.id)), new Set<string>())
const open = ref<Letter | null>(null)
function show(x: Letter) {
  open.value = x
  speak(x.t, course.value!.voice)
}
</script>

<template>
  <div v-if="course" class="flex flex-col gap-8">
    <PageHeader title="Las letras" lede="No hace falta estudiarlas todas de golpe: tus tarjetas traen cinco nuevas al día. Aquí puedes tocarlas y oírlas cuando quieras.">
      <RouterLink :to="`/idiomas/${id}`" class="text-[15px] text-teal underline underline-offset-4">Volver a {{ course.name }}</RouterLink>
    </PageHeader>
    <VoiceNote :course="course" />
    <p v-if="open" class="panel-hl sticky top-20 z-10 flex items-center gap-4 p-4" role="status"><span class="text-4xl" :lang="course.voice">{{ open.t }}</span><span><b class="text-lg text-teal">{{ open.r }}</b><br />{{ open.hint }}</span></p>
    <section v-for="d in course.letters" :key="d.title" class="flex flex-col gap-3">
      <h2 class="text-2xl">{{ d.title }}</h2>
      <div class="flex flex-wrap gap-2">
        <button v-for="x in d.items" :key="x.t" type="button" class="flex min-w-[60px] flex-col items-center rounded border px-2 py-1.5 hover:border-teal" :class="known.has(`${course.id}:letra:${x.t}`) ? 'border-teal/60 bg-teal-soft' : 'border-line bg-surface'" @click="show(x)">
          <span class="text-2xl" :lang="course.voice">{{ x.t }}</span><span class="text-[13.5px] text-muted">{{ x.r }}</span>
        </button>
      </div>
    </section>
  </div>
  <p v-else class="text-muted">{{ missing ? 'Ese idioma no está disponible.' : 'Abriendo…' }}</p>
</template>

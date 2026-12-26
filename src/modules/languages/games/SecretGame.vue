<script setup lang="ts">
import { computed, ref } from 'vue'
import SayButton from '../components/SayButton.vue'
import type { Course } from '../course'
import type { Card } from '../srs'
import { speak } from '../speak'
import { secretStars, shuffle } from './logic'

const props = defineProps<{ course: Course; pool: Card[] }>()
const emit = defineEmits<{ (e: 'end', stars: number): void }>()
const items = shuffle(props.course.secret.items)
const secret = items[Math.floor(Math.random() * items.length)]
const asked = ref<Record<string, boolean>>({})
const guess = ref<string | null>(null)
const help = ref(false)
const count = computed(() => Object.keys(asked.value).length)

function ask(q: Course['secret']['questions'][number]) {
  asked.value = { ...asked.value, [q.id]: secret.yes.includes(q.id) }
  speak(q.t, props.course.voice)
}
function choose(t: string) {
  if (guess.value) return
  guess.value = t
  emit('end', secretStars(t === secret.t, count.value))
}
</script>

<template>
  <section class="flex flex-col gap-6">
    <p>Pienso en una de estas cosas. Pregunta lo menos posible y luego tócala.</p>
    <div class="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-7">
      <button v-for="x in items" :key="x.t" type="button" class="btn-ghost flex-col !gap-0 !px-1" :disabled="!!guess" :class="guess && x.t === secret.t ? '!border-teal !text-teal !opacity-100' : guess === x.t ? '!border-red !opacity-100' : ''" @click="choose(x.t)">
        <span class="text-3xl" aria-hidden="true">{{ x.icon }}</span><span :lang="course.voice">{{ x.t }}</span><span class="text-[13px] font-normal text-muted">{{ x.es }}</span>
      </button>
    </div>
    <div class="flex flex-col">
      <div class="mb-2 flex items-center justify-between"><h2 class="text-xl">Tus preguntas: {{ count }}</h2><button type="button" class="text-[15px] text-teal underline underline-offset-4" @click="help = !help">{{ help ? 'Sin traducción' : 'Ver traducción' }}</button></div>
      <div v-for="q in course.secret.questions" :key="q.id" class="flex items-center gap-3 border-t border-line py-2">
        <SayButton :text="q.t" :lang="course.voice" />
        <span class="flex min-w-0 flex-1 flex-col"><span class="text-lg" :lang="course.voice">{{ q.t }}</span><span class="text-[15px] text-muted">{{ q.r }}<template v-if="help"> · {{ q.es }}</template></span></span>
        <b v-if="q.id in asked" :class="asked[q.id] ? 'text-teal' : 'text-red'">{{ asked[q.id] ? 'Sí' : 'No' }}</b>
        <button v-else type="button" class="btn-ghost" :disabled="!!guess" @click="ask(q)">Preguntar</button>
      </div>
    </div>
    <p v-if="guess" role="status"><b>{{ guess === secret.t ? '¡Era eso!' : 'No era eso.' }}</b> Pensaba en {{ secret.r }}, {{ secret.es }}.</p>
  </section>
</template>

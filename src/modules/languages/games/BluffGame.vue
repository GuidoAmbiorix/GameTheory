<script setup lang="ts">
import { computed, ref } from 'vue'
import SayButton from '../components/SayButton.vue'
import type { Course } from '../course'
import type { Card } from '../srs'
import { claims, shareStars } from './logic'

const props = defineProps<{ course: Course; pool: Card[] }>()
const emit = defineEmits<{ (e: 'end', stars: number): void }>()
const deck = claims(props.pool, 8)
const i = ref(0)
const said = ref<boolean | null>(null)
const hits = ref(0)
const over = ref(false)
const c = computed(() => deck[i.value])
const lies = computed(() => deck.slice(0, i.value + (said.value === null ? 0 : 1)).filter((x) => x.lie).length)

function judge(lie: boolean) {
  said.value = lie
  if (lie === c.value.lie) hits.value++
}
function next() {
  if (i.value === deck.length - 1) {
    over.value = true
    return emit('end', shareStars(hits.value / deck.length))
  }
  i.value++
  said.value = null
}
</script>

<template>
  <section class="flex flex-col gap-5">
    <p class="flex justify-between tabular-nums text-muted"><span>{{ i + 1 }} de {{ deck.length }}</span><span>{{ hits }} aciertos, {{ lies }} faroles vistos</span></p>
    <div class="card flex flex-col items-center gap-3 !p-6 text-center">
      <span class="text-[clamp(26px,7vw,36px)] font-semibold" :lang="course.voice">{{ c.card.t }}</span>
      <SayButton :text="c.card.t" :lang="course.voice" label="Oír" />
      <p>La máquina asegura que significa <b>«{{ c.says }}»</b>.</p>
    </div>
    <div v-if="said === null" class="grid grid-cols-2 gap-2"><button type="button" class="btn-ghost justify-center !py-3" @click="judge(false)">Le creo</button><button type="button" class="btn-ghost justify-center !py-3" @click="judge(true)">Es un farol</button></div>
    <div v-else-if="!over" class="flex flex-wrap items-center gap-4" role="status"><p><b>{{ said === c.lie ? 'Bien visto.' : 'Te la coló.' }}</b> {{ c.lie ? 'Mentía' : 'Decía la verdad' }}: {{ c.card.r }} es «{{ c.card.es }}».</p><button type="button" class="btn-primary" @click="next">{{ i < deck.length - 1 ? 'Siguiente' : 'Ver resultado' }}</button></div>
  </section>
</template>

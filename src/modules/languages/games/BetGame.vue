<script setup lang="ts">
import { computed, ref } from 'vue'
import SayButton from '../components/SayButton.vue'
import type { Course } from '../course'
import type { Card } from '../srs'
import { BETS, betScore, quizzes, shareStars } from './logic'

const props = defineProps<{ course: Course; pool: Card[] }>()
const emit = defineEmits<{ (e: 'end', stars: number): void }>()
const deck = quizzes(props.pool, 8)
const i = ref(0)
const pick = ref<string | null>(null)
const gain = ref<number | null>(null)
const points = ref(0)
const over = ref(false)
const q = computed(() => deck[i.value])

function bet(p: number) {
  gain.value = betScore(p, pick.value === q.value.card.es)
  points.value += gain.value
}
function next() {
  if (i.value === deck.length - 1) {
    over.value = true
    return emit('end', shareStars(points.value / (deck.length * 100)))
  }
  i.value++
  pick.value = gain.value = null
}
</script>

<template>
  <section class="flex flex-col gap-5">
    <p class="flex justify-between tabular-nums text-muted"><span>{{ i + 1 }} de {{ deck.length }}</span><span>{{ points }} puntos</span></p>
    <div class="card flex flex-col items-center gap-3 !p-6 text-center"><span class="text-[clamp(26px,7vw,36px)] font-semibold" :lang="course.voice">{{ q.card.t }}</span><SayButton :text="q.card.t" :lang="course.voice" label="Oír" /></div>
    <div class="grid gap-2 sm:grid-cols-2">
      <button v-for="o in q.options" :key="o" type="button" class="btn-ghost !py-3 text-left" :disabled="gain !== null" :aria-pressed="pick === o" :class="gain !== null && o === q.card.es ? '!border-teal !text-teal !opacity-100' : pick === o ? (gain === null ? '!border-ink' : '!border-red !text-red !opacity-100') : ''" @click="pick = o">{{ o }}</button>
    </div>
    <div v-if="pick && gain === null" class="flex flex-col gap-2">
      <p>¿Cuánta seguridad tienes?</p>
      <div class="grid grid-cols-2 gap-2 sm:grid-cols-4"><button v-for="b in BETS" :key="b.p" type="button" class="btn-ghost flex-col !gap-0 !py-3" @click="bet(b.p)"><b>{{ b.label }}</b><span class="text-[13.5px] font-normal tabular-nums text-muted">+{{ betScore(b.p, true) }} / {{ betScore(b.p, false) }}</span></button></div>
    </div>
    <div v-if="gain !== null && !over" class="flex flex-wrap items-center gap-4" role="status"><p><b>{{ gain > 0 ? `+${gain}` : gain }}</b> puntos. {{ q.card.r }}: {{ q.card.es }}</p><button type="button" class="btn-primary" @click="next">{{ i < deck.length - 1 ? 'Siguiente' : 'Ver resultado' }}</button></div>
  </section>
</template>

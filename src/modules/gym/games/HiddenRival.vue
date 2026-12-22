<script setup lang="ts">
import { computed, ref } from 'vue'
import { PAY, STRATEGIES, bestScore, posterior, reply, score, type Act, type Round, type Strategy } from '../logic/dilemma'
import { dilemmaLevel } from '../logic/levels'
import type { GymResult } from '../records'

const props = defineProps<{ level: number }>()
const emit = defineEmits<{ (e: 'finished', r: GymResult): void }>()
const { pool: size, noise, goal } = dilemmaLevel(props.level)
const pool = STRATEGIES.slice(0, size)

const rival = ref<Strategy>(pool[0])
const rounds = ref<Round[]>([])
const length = ref(15)
const phase = ref<'play' | 'guess' | 'end'>('play')
const picked = ref<Strategy | null>(null)

function start() {
  rival.value = pool[Math.floor(Math.random() * pool.length)]
  // Final incierto: si supieras cuál es la última ronda, convendría traicionar en ella.
  length.value = 12 + Math.floor(Math.random() * 7)
  rounds.value = []
  picked.value = null
  phase.value = 'play'
}
start()

function play(mine: Act) {
  if (phase.value !== 'play') return
  const theirs = reply(rival.value, rounds.value, noise)
  rounds.value.push({ mine, theirs })
  if (rounds.value.length >= length.value) phase.value = 'guess'
}
const pts = computed(() => score(rounds.value))
const last = computed(() => rounds.value[rounds.value.length - 1])
const best = computed(() => bestScore(rival.value, length.value, noise))
const pct = computed(() => Math.round((pts.value / best.value) * 100))
const post = computed(() => posterior(pool, rounds.value, noise).filter((x) => x.p >= 0.01))

function choose(s: Strategy) {
  picked.value = s
  phase.value = 'end'
  const right = s.id === rival.value.id
  emit('finished', { stars: !right ? 0 : pct.value >= goal + 10 ? 3 : pct.value >= goal ? 2 : 1, score: pct.value, data: { points: pts.value, rounds: length.value, right: right ? 1 : 0 }, ref: rival.value.id })
}
const word = (a: Act) => (a === 'C' ? 'coopera' : 'traiciona')
</script>

<template>
  <div class="card flex flex-col gap-4 !p-5">
    <template v-if="phase === 'play'">
      <p>Juegas entre 12 y 18 rondas contra una estrategia oculta. Gana puntos y averigua cuál es. Meta: identificarla y lograr el {{ goal }} % de lo máximo posible contra ella.</p>
      <div class="grid grid-cols-2 gap-2 text-center font-mono text-[13px] sm:grid-cols-4">
        <span class="rounded-lg border border-line p-2">Cooperan ambos<br /><b class="text-teal">+{{ PAY.C.C }}</b></span>
        <span class="rounded-lg border border-line p-2">Solo tú traicionas<br /><b class="text-teal">+{{ PAY.D.C }}</b></span>
        <span class="rounded-lg border border-line p-2">Traicionan ambos<br /><b class="text-teal">+{{ PAY.D.D }}</b></span>
        <span class="rounded-lg border border-line p-2">Solo tú cooperas<br /><b class="text-teal">+{{ PAY.C.D }}</b></span>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <button class="btn-primary" @click="play('C')">Cooperar</button>
        <button class="btn-red" @click="play('D')">Traicionar</button>
        <span class="font-mono text-[13px] text-muted">Ronda {{ rounds.length + 1 }} · {{ pts }} puntos</span>
      </div>
      <p v-if="last" aria-live="polite">El rival <b :class="last.theirs === 'C' ? 'text-teal' : 'text-red'">{{ word(last.theirs) }}</b>. Sumas {{ PAY[last.mine][last.theirs] }}.</p>
      <p v-if="noise" class="text-[14px] text-muted">En este nivel el rival se equivoca el {{ noise * 100 }} % de las veces.</p>
    </template>
    <div v-if="rounds.length" class="flex flex-col gap-1">
      <span class="font-mono text-[12px] text-muted">Arriba tú, abajo el rival · C coopera, T traiciona</span>
      <ol class="flex flex-wrap gap-x-1 gap-y-2 font-mono text-[13px]">
        <li v-for="(r, k) in rounds" :key="k" class="flex flex-col gap-0.5">
          <span v-for="who in (['mine', 'theirs'] as const)" :key="who" class="grid h-6 w-6 place-items-center rounded font-bold text-bg" :class="r[who] === 'C' ? 'bg-teal' : 'bg-red'">{{ r[who] === 'C' ? 'C' : 'T' }}</span>
        </li>
      </ol>
    </div>
    <template v-if="phase === 'guess'">
      <h2 class="text-xl font-bold">Terminó. ¿Quién era?</h2>
      <div class="grid gap-2 sm:grid-cols-2"><button v-for="s in pool" :key="s.id" class="btn-ghost !flex-col !items-start !gap-0 text-left" @click="choose(s)"><b>{{ s.name }}</b><span class="text-[13px] font-normal text-muted">{{ s.text }}</span></button></div>
    </template>
    <template v-if="phase === 'end'">
      <h2 class="text-2xl font-bold" :class="picked?.id === rival.id ? 'text-teal' : 'text-red'">{{ picked?.id === rival.id ? 'La identificaste' : 'Era otra' }}: {{ rival.name }}</h2>
      <p>{{ rival.text }} Sacaste {{ pts }} puntos, el {{ pct }} % de lo que se espera de la mejor respuesta ({{ Math.round(best) }}).</p>
      <div>
        <h3 class="font-bold">Lo que tus jugadas permitían saber</h3>
        <ul class="mt-1 flex flex-col gap-1 font-mono text-[13px]"><li v-for="x in post" :key="x.s.id" class="flex justify-between gap-3 border-t border-line pt-1" :class="x.s.id === rival.id ? 'text-teal' : 'text-muted'"><span>{{ x.s.name }}</span><span>{{ Math.round(x.p * 100) }} %</span></li></ul>
      </div>
      <p class="text-[15px] text-muted">{{ post.length > 1 && post[0].p < 0.9 ? 'Varias estrategias explican lo mismo. Distinguirlas exige probar algo distinto, y esa prueba tiene un costo: esa es la decisión.' : 'Tus pruebas bastaban para distinguirla.' }}</p>
      <button class="btn-primary self-start" @click="start">Otro rival</button>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { START_LIMIT, nextLimit, puzzleFor, type Puzzle } from '../logic/matrix'
import { median } from '../logic/stats'
import type { GymResult } from '../records'

const props = defineProps<{ level: number }>()
const emit = defineEmits<{ (e: 'finished', r: GymResult): void }>()
const TOTAL = 15

const phase = ref<'intro' | 'play' | 'feedback' | 'end'>('intro')
const n = ref(0)
const p = ref<Puzzle | null>(null)
const limit = ref(START_LIMIT[props.level - 1])
const hits = ref(0)
const times = ref<number[]>([])
const last = ref<{ ok: boolean; picked: number | null } | null>(null)
let shownAt = 0
let timer = 0
onBeforeUnmount(() => clearTimeout(timer))

const ASK = {
  respuesta: 'El rival juega la columna marcada. ¿Tu mejor fila?',
  dominante: '¿Tienes una fila dominante?',
  rival: 'Piensa qué hará el rival. ¿Qué fila juegas?',
  nash: '¿Dónde está el equilibrio de Nash?',
}

function start() {
  n.value = 0
  hits.value = 0
  times.value = []
  limit.value = START_LIMIT[props.level - 1]
  ask()
}
function ask() {
  p.value = puzzleFor(props.level)
  n.value++
  phase.value = 'play'
  shownAt = performance.now()
  timer = window.setTimeout(() => answer(null), limit.value)
}
function answer(k: number | null) {
  if (phase.value !== 'play' || !p.value) return
  clearTimeout(timer)
  const ok = k === p.value.answer
  if (ok) {
    hits.value++
    times.value.push(performance.now() - shownAt)
  }
  limit.value = nextLimit(limit.value, ok)
  last.value = { ok, picked: k }
  phase.value = 'feedback'
  // Un acierto sigue solo; un fallo espera a que leas el porqué.
  if (ok) timer = window.setTimeout(advance, 550)
}
function advance() {
  clearTimeout(timer)
  if (n.value < TOTAL) return ask()
  phase.value = 'end'
  emit('finished', { result: hits.value >= 12 ? 'win' : 'loss', score: Math.round(median(times.value)), data: { hits: hits.value, total: TOTAL } })
}
const advice = computed(() => {
  const r = hits.value / TOTAL
  if (r < 0.7) return 'Vas más rápido de lo que piensas bien. Frena: compara primero solo tus números y luego los del rival.'
  if (r > 0.9) return 'Preciso y con margen: prueba el nivel siguiente o responde antes.'
  return 'Buen punto: el reloj te exige sin hacerte adivinar.'
})
function onKey(e: KeyboardEvent) {
  if (phase.value === 'play' && /^[1-5]$/.test(e.key) && Number(e.key) <= p.value!.options.length) answer(Number(e.key) - 1)
  else if (phase.value === 'feedback' && !last.value!.ok && e.key === 'Enter') { e.preventDefault(); advance() }
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <div class="card flex flex-col gap-4 !p-5">
    <template v-if="phase === 'intro'">
      <p>15 matrices. En cada casilla, <b class="text-teal">tu pago</b> va primero y <b class="text-gold">el del rival</b> después. El tiempo se acorta si aciertas y se alarga si fallas.</p>
      <p class="text-[14px] text-muted">Meta: 12 aciertos. Primero preciso, luego rápido. Teclas 1–5 para responder.</p>
      <button class="btn-primary self-start" @click="start">Empezar</button>
    </template>
    <template v-else-if="phase !== 'end' && p">
      <div class="flex items-center justify-between font-mono text-[12px] text-muted"><span>{{ n }} / {{ TOTAL }}</span><span>{{ hits }} aciertos</span></div>
      <span class="block h-1.5 overflow-hidden rounded-full bg-line"><span :key="n" class="block h-full origin-left bg-teal" :class="phase === 'play' ? 'drain' : 'opacity-0'" :style="{ animationDuration: limit + 'ms' }"></span></span>
      <h2 class="text-xl font-bold">{{ ASK[p.kind] }}</h2>
      <table class="mx-auto w-full max-w-md table-fixed border-separate border-spacing-1.5 text-center">
        <thead><tr class="font-mono text-[12px] text-gold"><th class="w-[22%]"></th><th v-for="(c, k) in ['Izquierda', 'Derecha']" :key="c" class="font-bold" :class="p.col !== undefined && p.col !== k ? 'opacity-30' : ''">{{ c }}{{ p.col === k ? ' ▼' : '' }}</th></tr></thead>
        <tbody>
          <tr v-for="r in [0, 1]" :key="r">
            <th class="font-mono text-[12px] text-teal">{{ ['Arriba', 'Abajo'][r] }}</th>
            <td v-for="c in [0, 1]" :key="c" class="rounded-xl border border-line bg-bg py-4 font-mono text-2xl font-bold" :class="p.col !== undefined && p.col !== c ? 'opacity-30' : ''">
              <span class="text-teal">{{ p.a[r][c] }}</span><span class="mx-1.5 text-muted">·</span><span class="text-gold">{{ p.b[r][c] }}</span>
            </td>
          </tr>
        </tbody>
      </table>
      <div class="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:justify-center">
        <button v-for="(o, k) in p.options" :key="o" class="btn-ghost justify-center" :disabled="phase === 'feedback'" :class="phase === 'feedback' && k === p.answer ? '!border-teal !bg-teal-soft !text-teal !opacity-100' : phase === 'feedback' && k === last?.picked ? '!border-red !text-red !opacity-100' : ''" @click="answer(k)">{{ o }}</button>
      </div>
      <div v-if="phase === 'feedback' && !last?.ok" class="flex flex-wrap items-center gap-3 rounded-xl bg-gold-soft p-3 text-[15px]">
        <span class="min-w-0 flex-1"><b class="text-gold">{{ last?.picked === null ? 'Se acabó el tiempo.' : 'No.' }}</b> {{ p.why }}</span>
        <button class="btn-primary" @click="advance">Seguir</button>
      </div>
    </template>
    <template v-else>
      <h2 class="text-2xl font-bold">{{ hits }} de {{ TOTAL }} · {{ times.length ? (median(times) / 1000).toFixed(1) + ' s' : 'sin aciertos' }}</h2>
      <p>{{ advice }}</p>
      <button class="btn-primary self-start" @click="start">Otra ronda</button>
    </template>
  </div>
</template>

<style scoped>
.drain { animation: drain linear forwards; }
@keyframes drain { to { transform: scaleX(0); } }
</style>

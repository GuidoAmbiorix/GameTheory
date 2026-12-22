<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import { IconChessKnightFilled, IconChessRookFilled } from '@tabler/icons-vue'
import { stepStair, type Stair } from '../logic/stats'
import { visualLevel } from '../logic/levels'
import type { GymResult } from '../records'

const props = defineProps<{ level: number }>()
const emit = defineEmits<{ (e: 'finished', r: GymResult): void }>()
const TOTAL = 24
const { goal, noise: NOISE } = visualLevel(props.level)
const MIN = 17

const phase = ref<'intro' | 'fix' | 'show' | 'mask' | 'center' | 'side' | 'result' | 'end'>('intro')
const n = ref(0)
const stair = ref<Stair>({ value: goal * 1.8, streak: 0 })
const center = ref(0)
const target = ref(0)
const noise = ref<number[]>([])
const pickCenter = ref(0)
const ok = ref(false)
const used = ref<number[]>([])
const hits = ref(0)
const final = ref(0)
let timer = 0
let raf = 0
onBeforeUnmount(() => { clearTimeout(timer); cancelAnimationFrame(raf) })

// 24 puntos en 3 anillos de 8; el blanco va siempre en el anillo exterior.
const spots = Array.from({ length: 24 }, (_, i) => {
  const a = ((i % 8) * Math.PI) / 4
  const r = [18, 30, 42][Math.floor(i / 8)]
  return { left: 50 + r * Math.cos(a) + '%', top: 50 + r * Math.sin(a) + '%' }
})

function start() {
  n.value = 0
  hits.value = 0
  used.value = []
  stair.value = { value: goal * 1.8, streak: 0 }
  trial()
}
function trial() {
  n.value++
  center.value = Math.random() < 0.5 ? 0 : 1
  target.value = Math.floor(Math.random() * 8)
  noise.value = Array.from({ length: 24 }, (_, i) => i).filter((i) => i !== 16 + target.value).map((i) => ({ i, k: Math.random() })).sort((a, b) => a.k - b.k).slice(0, NOISE).map((x) => x.i)
  phase.value = 'fix'
  timer = window.setTimeout(() => {
    phase.value = 'show'
    let t0 = 0
    // Se cuenta desde el primer cuadro pintado; se apaga en el cuadro más cercano a la duración pedida.
    const tick = (t: number) => {
      if (!t0) t0 = t
      if (t - t0 >= stair.value.value - 9) {
        used.value.push(Math.max(MIN, t - t0))
        phase.value = 'mask'
        timer = window.setTimeout(() => (phase.value = 'center'), 300)
      } else raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
  }, 700)
}
function answerCenter(k: number) {
  pickCenter.value = k
  phase.value = 'side'
}
function answerSide(k: number) {
  if (phase.value !== 'side') return
  ok.value = pickCenter.value === center.value && k === target.value
  if (ok.value) hits.value++
  stair.value = stepStair(stair.value, ok.value, MIN, 800)
  phase.value = 'result'
  timer = window.setTimeout(() => (n.value < TOTAL ? trial() : end()), 700)
}
function end() {
  // Media geométrica de los últimos 8 destellos, cuando la escalera ya se estabilizó.
  final.value = Math.round(Math.exp(used.value.slice(-8).reduce((s, x) => s + Math.log(x), 0) / 8))
  phase.value = 'end'
  emit('finished', { stars: final.value <= goal * 0.7 ? 3 : final.value <= goal * 0.85 ? 2 : final.value <= goal ? 1 : 0, score: final.value, data: { hits: hits.value, total: TOTAL } })
}
</script>

<template>
  <div class="card flex flex-col items-center gap-4 !p-5">
    <div v-if="phase === 'intro'" class="flex flex-col gap-3 self-stretch">
      <p>Mira la cruz. Aparece un destello con una <b>pieza en el centro</b> (caballo o torre) y un <b class="text-[#f2c14e]">círculo dorado</b> en el borde. Di qué pieza era y dónde estaba el círculo.</p>
      <p class="text-[14px] text-muted">24 destellos. Dos aciertos seguidos los hacen más breves; un fallo, más largos. Meta: {{ goal }} ms o menos. Si los destellos te molestan o tienes epilepsia fotosensible, no uses este ejercicio.</p>
      <button class="btn-primary self-start" @click="start">Empezar</button>
    </div>
    <div v-else-if="phase === 'end'" class="flex flex-col gap-3 self-stretch">
      <h2 class="text-2xl font-bold">{{ final }} ms</h2>
      <p>Es la duración a la que aciertas unas 7 de cada 10 veces. {{ final <= goal ? 'Meta cumplida.' : 'Compárala con tus próximas sesiones, no con la de otros: depende también de la pantalla.' }}</p>
      <button class="btn-primary self-start" @click="start">Otra ronda</button>
    </div>
    <template v-else>
      <div class="flex w-full justify-between font-mono text-[12px] text-muted"><span>{{ n }} / {{ TOTAL }}</span><span>{{ hits }} aciertos</span></div>
      <div class="relative aspect-square w-full max-w-[440px] overflow-hidden rounded-2xl border border-line bg-bg">
        <span v-if="phase === 'fix'" class="absolute inset-0 grid place-items-center font-mono text-3xl text-muted">+</span>
        <template v-if="phase === 'show'">
          <span class="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-ink"><component :is="center ? IconChessRookFilled : IconChessKnightFilled" :size="40" /></span>
          <span v-for="i in noise" :key="i" class="absolute h-6 w-6 -translate-x-1/2 -translate-y-1/2 rotate-45 border-2 border-muted" :style="spots[i]"></span>
          <span class="absolute h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#f2c14e]" :style="spots[16 + target]"></span>
        </template>
        <span v-if="phase === 'mask'" class="mask absolute inset-0"></span>
        <div v-if="phase === 'center'" class="absolute inset-0 flex flex-col items-center justify-center gap-3">
          <span class="font-bold">¿Qué pieza?</span>
          <div class="flex gap-3">
            <button class="btn-ghost" aria-label="Caballo" @click="answerCenter(0)"><IconChessKnightFilled :size="36" /></button>
            <button class="btn-ghost" aria-label="Torre" @click="answerCenter(1)"><IconChessRookFilled :size="36" /></button>
          </div>
        </div>
        <template v-if="phase === 'side' || phase === 'result'">
          <span class="absolute inset-0 grid place-items-center font-bold" :class="phase === 'result' ? (ok ? 'text-teal' : 'text-red') : ''">{{ phase === 'side' ? '¿Dónde?' : ok ? '✓' : '✗' }}</span>
          <button v-for="k in 8" :key="k" class="absolute h-12 w-12 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 transition" :class="phase === 'result' && k - 1 === target ? 'border-gold bg-gold' : 'border-line hover:border-teal'" :style="spots[15 + k]" :disabled="phase === 'result'" :aria-label="`Posición ${k}`" @click="answerSide(k - 1)"></button>
        </template>
      </div>
    </template>
  </div>
</template>

<style scoped>
/* Trama de contraste medio: borra la imagen sin un destello brillante. */
.mask { background: repeating-conic-gradient(rgb(var(--gt-line)) 0 25%, rgb(var(--gt-surface)) 0 50%) 0 0 / 28px 28px; }
</style>

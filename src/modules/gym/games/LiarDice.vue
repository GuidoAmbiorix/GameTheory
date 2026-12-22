<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { count, higher, liarLevel, liarMove, roll, truth, type Bid } from '../logic/liar'
import type { GymResult } from '../records'

const props = defineProps<{ level: number }>()
const emit = defineEmits<{ (e: 'finished', r: GymResult): void }>()
const { dice } = liarLevel(props.level)
const GOAL = 3

const phase = ref<'intro' | 'play' | 'show' | 'end'>('intro')
const mine = ref<number[]>([])
const his = ref<number[]>([])
const log = ref<{ me: boolean; b: Bid }[]>([])
const score = ref<[number, number]>([0, 0])
const turn = ref<'me' | 'it'>('me')
const pick = ref<Bid>({ n: 1, face: 1 })
const caller = ref(false)
const right = ref(0)
const decisions = ref(0)
let round = 0
let timer = 0
onBeforeUnmount(() => clearTimeout(timer))

const last = computed(() => log.value[log.value.length - 1]?.b ?? null)
const odds = (b: Bid) => Math.round(truth(mine.value, dice, b) * 100)
const real = computed(() => (last.value ? count([...mine.value, ...his.value], last.value.face) : 0))
const isTrue = computed(() => !!last.value && real.value >= last.value.n)
/** ¿Ganaste la ronda? Gana quien llamó si era mentira; si era cierta, quien apostó. */
const iWin = computed(() => caller.value !== isTrue.value)
const say = (b: Bid) => `${b.n} ${b.n === 1 ? 'dado' : 'dados'} de ${b.face}`

function start() {
  round++
  mine.value = roll(dice)
  his.value = roll(dice)
  log.value = []
  phase.value = 'play'
  turn.value = round % 2 ? 'me' : 'it'
  suggest()
  if (turn.value === 'it') machine()
}
/** Deja el selector en la apuesta mínima que supera la anterior. */
function suggest() {
  const l = last.value
  pick.value = !l ? { n: 1, face: mine.value[0] } : l.face < 6 ? { n: l.n, face: l.face + 1 } : { n: Math.min(l.n + 1, dice * 2), face: 1 }
}
function machine() {
  timer = window.setTimeout(() => {
    const b = liarMove(his.value, dice, last.value, log.value.filter((x) => x.me).map((x) => x.b.face), props.level)
    if (!b) return reveal(false)
    log.value.push({ me: false, b })
    turn.value = 'me'
    suggest()
  }, 900)
}
function bid() {
  if (!higher(pick.value, last.value)) return
  log.value.push({ me: true, b: { ...pick.value } })
  turn.value = 'it'
  machine()
}
function reveal(me: boolean) {
  if (me) {
    decisions.value++
    if (odds(last.value!) < 50) right.value++
  }
  caller.value = me
  score.value[iWin.value ? 0 : 1]++
  phase.value = 'show'
}
function next() {
  if (Math.max(...score.value) < GOAL) return start()
  phase.value = 'end'
  const [a, b] = score.value
  emit('finished', { stars: a < GOAL ? 0 : 3 - b, score: a - b, data: { calls: decisions.value, right: right.value } })
}
</script>

<template>
  <div class="card flex flex-col gap-4 !p-5">
    <template v-if="phase === 'intro'">
      <p>Cada uno tira {{ dice }} dados y solo ve los suyos. Por turnos se apuesta cuántos dados de un número hay <b>entre los dos</b>. Cada apuesta debe superar la anterior: más dados, o los mismos con un número mayor.</p>
      <p>En lugar de subir puedes decir <b class="text-teal">mentira</b>. Se destapan los dados: si la apuesta era cierta, gana quien la hizo; si no, gana quien la llamó.</p>
      <p class="text-[15px] text-muted">El primero en ganar {{ GOAL }} rondas pasa. Cada ronda que pierdas quita una estrella.</p>
      <button class="btn-primary self-start" @click="start">Tirar los dados</button>
    </template>
    <template v-else>
      <div class="flex gap-4 font-mono text-[13px] text-muted"><span>Tú <b class="text-teal">{{ score[0] }}</b></span><span>Máquina <b class="text-red">{{ score[1] }}</b></span><span>{{ dice * 2 }} dados en total</span></div>
      <template v-if="phase !== 'end'">
        <div v-for="side in ['Máquina', 'Tú']" :key="side" class="flex flex-wrap items-center gap-3">
          <span class="w-20 font-bold">{{ side }}</span>
          <svg v-for="(d, k) in side === 'Tú' ? mine : his" :key="k" viewBox="0 0 30 30" class="die h-11 w-11" :aria-label="side === 'Tú' || phase === 'show' ? `dado ${d}` : 'dado oculto'" role="img">
            <rect x="1" y="1" width="28" height="28" rx="6" :fill="side === 'Tú' || phase === 'show' ? (phase === 'show' && last?.face === d ? '#fbbf24' : '#fbf8ee') : '#1a2e05'" stroke="#84cc16" />
            <template v-if="side === 'Tú' || phase === 'show'"><circle v-for="(p, i) in [[], [[15, 15]], [[8, 8], [22, 22]], [[8, 8], [15, 15], [22, 22]], [[8, 8], [22, 22], [8, 22], [22, 8]], [[8, 8], [22, 22], [8, 22], [22, 8], [15, 15]], [[8, 7], [8, 15], [8, 23], [22, 7], [22, 15], [22, 23]]][d]" :key="i" :cx="p[0]" :cy="p[1]" r="2.6" fill="#16201b" /></template>
            <text v-else x="15" y="21" text-anchor="middle" font-size="16" font-weight="700" fill="#a3e635">?</text>
          </svg>
        </div>
        <ol v-if="log.length" class="flex flex-wrap gap-2 text-[14px]"><li v-for="(x, k) in log" :key="k" class="rounded-lg border px-2.5 py-1" :class="k === log.length - 1 ? 'border-gold bg-gold-soft font-bold' : 'border-line text-muted'">{{ x.me ? 'Tú' : 'Máquina' }}: {{ say(x.b) }}</li></ol>
      </template>
      <template v-if="phase === 'play'">
        <p v-if="turn === 'it'" class="font-mono text-[13px] text-teal">&gt; la máquina piensa…</p>
        <template v-else>
          <div class="flex flex-wrap items-center gap-2" role="group" aria-label="Tu apuesta">
            <button class="btn-ghost !px-3" aria-label="Menos dados" :disabled="pick.n <= 1" @click="pick.n--">−</button><b class="w-20 text-center">{{ pick.n }} {{ pick.n === 1 ? 'dado' : 'dados' }}</b><button class="btn-ghost !px-3" aria-label="Más dados" :disabled="pick.n >= dice * 2" @click="pick.n++">+</button>
            <span>de</span>
            <button v-for="f in 6" :key="f" class="btn-ghost !px-3" :class="pick.face === f ? '!border-teal !bg-teal-soft !text-teal' : ''" :aria-pressed="pick.face === f" @click="pick.face = f">{{ f }}</button>
          </div>
          <p v-if="level <= 3" class="font-mono text-[12px] text-muted">Ayuda: tu apuesta sería cierta {{ odds(pick) }} de cada 100 veces<template v-if="last">; la de la máquina, {{ odds(last) }}</template>.</p>
          <div class="flex flex-wrap gap-2"><button class="btn-primary" :disabled="!higher(pick, last)" @click="bid">Apostar {{ say(pick) }}</button><button v-if="last" class="btn-red" @click="reveal(true)">¡Mentira!</button></div>
        </template>
      </template>
      <template v-else-if="phase === 'show' && last">
        <p class="text-xl font-bold" :class="iWin ? 'text-teal' : 'text-red'">{{ caller ? 'Llamaste' : 'La máquina llamó' }}: había {{ real }}. {{ iWin ? 'Ganas la ronda' : 'Pierdes la ronda' }}</p>
        <p class="rounded-xl bg-bg p-3 text-[15px]">Con solo tus dados, «{{ say(last) }}» era cierta {{ odds(last) }} de cada 100 veces. {{ caller ? (odds(last) < 50 ? 'Llamar era lo más probable de acertar, saliera como saliera.' : 'Era más probable que fuera cierta: los números no apoyaban la llamada.') : 'Eso es lo que sabías tú; la máquina calculó con los suyos y con lo que apostaste.' }}</p>
        <button class="btn-primary self-start" @click="next">{{ Math.max(...score) >= GOAL ? 'Ver resultado' : 'Siguiente ronda' }}</button>
      </template>
      <template v-else-if="phase === 'end'">
        <h2 class="text-2xl font-bold">{{ score[0] >= GOAL ? 'Ganaste' : 'Ganó la máquina' }} {{ score[0] }} a {{ score[1] }}</h2>
        <p v-if="decisions">Llamaste {{ decisions }} {{ decisions === 1 ? 'vez' : 'veces' }}; en {{ right }} la mentira era lo más probable.</p>
        <p>Recuerda la cuenta base: de los {{ dice }} dados que no ves, cada número aparece en promedio {{ (dice / 6).toFixed(1).replace('.', ',') }} veces. Suma los tuyos y compara.</p>
      </template>
    </template>
  </div>
</template>

<style scoped>
.die { animation: roll .35s ease-out; }
@keyframes roll { from { transform: rotate(-120deg) scale(.4); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .die { animation: none; } }
</style>

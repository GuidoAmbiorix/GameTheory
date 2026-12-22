<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef } from 'vue'
import DominoBoard from './DominoBoard.vue'
import { apply, dealHands, legal, newHand, sameMove, teamOf, type DMove, type DState, type Seat } from './rules'
import CoachPanel from '@/modules/school/CoachPanel.vue'
import { look } from './school/coach'
import { BRANCHES } from './school/framework'
import { PARTNER, botMove, dominoLevel, rate } from './bot'

const props = defineProps<{ difficulty: number }>()
const emit = defineEmits<{ (e: 'finished', result: 'win' | 'loss' | 'draw'): void }>()

const { worlds, slip, goal } = dominoLevel(props.difficulty)
const state = shallowRef<DState | null>(null)
const points = ref<[number, number]>([0, 0])
const hand = ref(0)
const over = ref(false)
const coach = ref(props.difficulty <= 3)
const notes = ref<string[]>([])
let starter: Seat = 0
let timer = 0
onBeforeUnmount(() => clearTimeout(timer))

function start() {
  points.value = [0, 0]
  hand.value = 0
  over.value = false
  deal()
}
function deal() {
  hand.value++
  notes.value = []
  const hands = dealHands()
  const first = hand.value === 1
  if (first) starter = hands.findIndex((h) => h.some((t) => t[0] === 6 && t[1] === 6)) as Seat
  state.value = newHand(hands, starter, first)
  step()
}
function step() {
  const s = state.value!
  if (s.over) {
    const o = s.over
    if (o.team !== null) points.value = points.value.map((p, k) => (k === o.team ? p + o.points : p)) as [number, number]
    // Sale quien dominó; tras un tranque, sale la misma mano si su pareja ganó, o el siguiente.
    starter = o.seat ?? (o.team === null || o.team === teamOf(starter) ? starter : (((starter + 1) % 4) as Seat))
    if (Math.max(...points.value) >= goal) {
      over.value = true
      emit('finished', points.value[0] >= goal ? 'win' : 'loss')
    }
  } else if (s.turn !== 0) {
    timer = window.setTimeout(() => {
      const partner = s.turn === 2
      state.value = apply(s, botMove(s, partner ? PARTNER : worlds, partner ? 0 : slip))
      step()
    }, legal(s)[0] ? 750 : 550)
  }
}
function play(m: DMove) {
  const s = state.value!
  if (s.over || s.turn !== 0) return
  if (legal(s).length > 1 && s.line.length) {
    const r = rate(s, 60)
    const mine = r.find((x) => sameMove(x.move, m))
    if (mine && r[0].value - mine.value > 15) notes.value.push(`Con ${s.line.length} fichas en la mesa jugaste ${m!.tile.join('·')}. Contando los repartos posibles, ${r[0].move!.tile.join('·')} rendía unos ${Math.round(r[0].value - mine.value)} puntos más.`)
  }
  state.value = apply(s, m)
  step()
}
const coaching = computed(() => (state.value && !state.value.over && state.value.turn === 0 ? look(state.value) : null))
const ending = computed(() => {
  const o = state.value?.over
  if (!o) return ''
  if (o.team === null) return 'Tranque empatado: nadie suma.'
  return `${o.team === 0 ? 'Tu pareja suma' : 'Los rivales suman'} ${o.points}${o.how === 'tranque' ? ' por tranque' : o.capicua ? ', con 25 de capicúa' : ''}.`
})
</script>

<template>
  <div class="flex flex-col gap-4">
    <div v-if="!state" class="card flex flex-col gap-3 !p-5">
      <p>Juegas con el compañero de enfrente contra los dos rivales. La primera mano sale con el doble seis; después sale quien dominó.</p>
      <ul class="list-disc pl-5 text-[15px] text-muted">
        <li>Quien domina suma para su pareja los puntos de las fichas que quedan en las otras tres manos.</li>
        <li>Capicúa (la última ficha entra por los dos lados): 25 más.</li>
        <li>Tranque: gana la pareja con menos puntos y suma todo. Si empatan, nadie suma.</li>
      </ul>
      <p class="text-[15px]">Gana la primera pareja que llega a <b class="text-teal">{{ goal }}</b>.</p>
      <label class="flex items-center gap-2 text-[15px]"><input v-model="coach" type="checkbox" class="accent-[#a3e635]" /> Entrenador COMPA en cada turno</label>
      <div class="flex flex-wrap gap-2"><button class="btn-primary" @click="start">Repartir</button><RouterLink to="/juegos/domino/escuela" class="btn-ghost">Aprender desde cero</RouterLink></div>
    </div>
    <template v-else>
      <div class="flex flex-wrap gap-4 font-mono text-[13px] text-muted">
        <span>Mano <b class="text-ink">{{ hand }}</b></span>
        <span>Nosotros <b class="text-teal">{{ points[0] }}</b></span>
        <span>Ellos <b class="text-red">{{ points[1] }}</b></span>
        <span>Meta {{ goal }}</span>
        <button class="ml-auto underline hover:text-teal" :aria-pressed="coach" @click="coach = !coach">{{ coach ? 'quitar' : 'poner' }} entrenador</button>
      </div>
      <div class="card flex justify-center !p-3 sm:!p-5"><DominoBoard :state="state" :interactive="state.turn === 0 && !state.over" @move="play" /></div>
      <CoachPanel v-if="coach && coaching" :branches="BRANCHES" :coaching="coaching" verdict="la escalera" />
      <div v-if="state.over" class="panel-hl flex flex-col gap-2 p-4" role="status">
        <div class="flex flex-wrap items-center gap-3">
          <b class="text-lg">{{ over ? (points[0] >= goal ? '¡Partida ganada!' : 'Ganaron los rivales') : ending }}</b>
          <button class="btn-primary ml-auto" @click="over ? start() : deal()">{{ over ? 'Otra partida' : 'Mano siguiente →' }}</button>
        </div>
        <p v-for="(n, k) in notes" :key="k" class="text-[15px]">{{ n }}</p>
        <p v-if="!notes.length" class="text-[14px] text-muted">Sin jugadas claramente peores en esta mano.</p>
      </div>
    </template>
  </div>
</template>

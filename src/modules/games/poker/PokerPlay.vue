<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef } from 'vue'
import GameCoach from '@/modules/school/GameCoach.vue'
import { look } from './school/coach'
import PokerBoard from './PokerBoard.vue'
import { act, net, randomDeal, type Action, type Hand } from './engine'
import { KUHN_STYLES, machineMove, pokerLevel, review, type Advice } from './ai'

const props = defineProps<{ difficulty: number }>()
const emit = defineEmits<{ (e: 'finished', result: 'win' | 'loss' | 'draw'): void }>()

const { kind, hands, style } = pokerLevel(props.difficulty)
const hand = shallowRef<Hand | null>(null)
const n = ref(0)
const chips = ref(0)
const notes = ref<Advice[]>([])
const good = ref(0)
const bad = ref(0)
const over = ref(false)
const coach = ref(props.difficulty <= 3)
const coaching = computed(() => (coach.value && hand.value && !hand.value.over && hand.value.turn === hand.value.hero ? look(hand.value) : null))
let timer = 0
onBeforeUnmount(() => clearTimeout(timer))

function start() {
  n.value = chips.value = good.value = bad.value = 0
  over.value = false
  next()
}
function next() {
  n.value++
  notes.value = []
  // El asiento alterna: nadie tiene siempre la ventaja de hablar después.
  hand.value = randomDeal(kind, (n.value % 2) as 0 | 1)
  step()
}
function step() {
  const h = hand.value!
  if (h.over) {
    chips.value += net(h, h.hero)
    if (n.value < hands) return
    over.value = true
    emit('finished', chips.value > 0 ? 'win' : chips.value < 0 ? 'loss' : 'draw')
  } else if (h.turn !== h.hero) {
    timer = window.setTimeout(() => {
      hand.value = act(hand.value!, machineMove(hand.value!, style))
      step()
    }, 700)
  }
}
function play({ a }: { a: Action }) {
  const h = hand.value!
  if (h.over || h.turn !== h.hero) return
  const r = review(h, a)
  if (r) {
    notes.value.push(r)
    if (r.good) good.value++
    else bad.value++
  }
  hand.value = act(h, a)
  step()
}
const signed = computed(() => (chips.value > 0 ? '+' : '') + chips.value)
</script>

<template>
  <div class="flex flex-col gap-4">
    <div v-if="!hand" class="card flex flex-col gap-3 !p-5">
      <template v-if="kind === 'kuhn'">
        <p><b>Póker de Kuhn.</b> Tres cartas: J, Q y K. Cada uno pone 1 y recibe una. Se puede apostar 1 una sola vez. Gana la carta más alta, o quien queda si el otro se retira.</p>
        <p class="text-[15px] text-muted">Rival: <b class="text-ink">{{ KUHN_STYLES[style].name }}</b>, {{ KUHN_STYLES[style].tip }}.</p>
      </template>
      <template v-else>
        <p><b>Hold'em mano a mano, con límite.</b> Dos cartas propias y cinco comunes. Ciegas de 1 y 2; las apuestas son de 2 antes del flop y en el flop, y de 4 en el turn y el river.</p>
      </template>
      <p class="text-[15px] text-muted">Ganas el nivel si terminas las {{ hands }} manos con fichas a favor. En tan pocas manos la suerte pesa: mira también la revisión de tus decisiones.</p>
      <GameCoach v-model="coach" game="poker" setup />
      <button class="btn-primary self-start" @click="start">Repartir</button>
    </div>
    <template v-else>
      <div class="flex flex-wrap gap-4 font-mono text-[13px] text-muted">
        <span>Mano <b class="text-ink">{{ n }} / {{ hands }}</b></span>
        <span>Fichas <b :class="chips > 0 ? 'text-teal' : chips < 0 ? 'text-red' : 'text-ink'">{{ signed }}</b></span>
        <span v-if="good + bad">Decisiones revisadas <b class="text-ink">{{ good }} bien · {{ bad }} a mejorar</b></span>
      </div>
      <div class="card flex justify-center !p-3 sm:!p-5"><PokerBoard :state="hand" :interactive="hand.turn === hand.hero" @move="play" /></div>
      <GameCoach v-if="!hand.over" v-model="coach" game="poker" :coaching="coaching" />
      <ul v-if="hand.over && notes.length" class="flex flex-col gap-2">
        <li v-for="(r, k) in notes" :key="k" class="rounded-xl px-3 py-2 text-[15px]" :class="r.good ? 'bg-teal-soft' : 'bg-gold-soft'">{{ r.text }}</li>
      </ul>
      <div v-if="over" class="panel-hl flex flex-wrap items-center gap-3 p-4">
        <b class="text-lg">{{ chips > 0 ? '¡Ganaste!' : chips < 0 ? 'Ganó la máquina' : 'Empate' }} {{ signed }} fichas</b>
        <span class="text-[14px] text-muted">{{ bad ? `Hubo ${bad} ${bad === 1 ? 'decisión' : 'decisiones'} a mejorar.` : 'Sin errores claros: el resto fue suerte.' }}</span>
        <button class="btn-primary ml-auto" @click="start">Otra partida</button>
      </div>
      <button v-else-if="hand.over" class="btn-primary self-center" @click="next">Mano siguiente →</button>
    </template>
  </div>
</template>

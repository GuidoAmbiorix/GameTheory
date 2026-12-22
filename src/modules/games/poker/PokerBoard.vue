<script setup lang="ts">
import { computed } from 'vue'
import { face, type Card } from './cards'
import { STREETS, betSize, debt, legal, made, net, pot, visible, type Action, type Hand } from './engine'
import { potOdds } from './ai'

const props = defineProps<{ state: Hand; interactive?: boolean }>()
const emit = defineEmits<{ (e: 'move', m: { a: Action }): void }>()

const me = computed(() => props.state.hero)
const you = computed(() => (1 - props.state.hero) as 0 | 1)
const board = computed(() => visible(props.state))
/** El rival enseña solo si hubo que comparar cartas. */
const open = computed(() => props.state.over?.how === 'show')
const slots = computed(() => (props.state.kind === 'kuhn' ? [] : Array.from({ length: 5 }, (_, k) => board.value[k] as Card | undefined)))
const buttons = computed(() => legal(props.state).map((a) => ({
  a,
  text: a === 'fold' ? 'Retirarse' : a === 'check' ? 'Pasar' : a === 'call' ? `Pagar ${debt(props.state)}` : props.state.bet[you.value] > 0 ? `Subir a ${props.state.bet[you.value] + betSize(props.state)}` : `Apostar ${betSize(props.state)}`,
})))
const result = computed(() => {
  const o = props.state.over
  if (!o) return ''
  const n = net(props.state, me.value)
  return n === 0 ? 'Empate: se reparte' : `${n > 0 ? 'Ganas' : 'Pierdes'} ${Math.abs(n)}${o.how === 'fold' ? (n > 0 ? ' · el rival se retira' : ' · te retiras') : ''}`
})
const last = (p: 0 | 1) => {
  const l = [...props.state.log].reverse().find((x) => x.p === p && x.street === props.state.street)
  return l ? { check: 'pasa', call: `paga ${l.amount}`, raise: `pone ${l.amount}`, fold: 'se retira' }[l.a] : ''
}
</script>

<template>
  <div class="flex w-full max-w-[560px] flex-col gap-4">
    <div class="felt flex flex-col items-center gap-4 rounded-[28px] border border-line px-3 py-5">
      <div v-for="p in [you, me]" :key="p" class="flex items-center gap-3" :class="p === me ? 'order-3' : 'order-1'">
        <div class="w-[84px] text-right">
          <b class="block text-[15px]">{{ p === me ? 'Tú' : 'Rival' }}</b>
          <span class="block font-mono text-[11px] text-muted">{{ state.kind === 'holdem' ? (p === 0 ? 'botón' : 'ciega grande') : p === 0 ? 'habla 1.º' : 'habla 2.º' }}</span>
        </div>
        <div class="flex gap-1.5">
          <span v-for="(c, k) in state.hole[p]" :key="`${c}-${p === me || open}`" class="pcard" :class="[p === me || open ? (face(c).red ? 'text-[#c62828]' : 'text-[#14201b]') : 'back', state.over?.winner === p && open ? 'win' : '']" :style="{ animationDelay: k * 70 + 'ms' }">
            <template v-if="p === me || open"><b>{{ face(c).rank }}</b><i>{{ face(c).suit }}</i></template>
            <span v-else class="sr-only">carta oculta</span>
          </span>
        </div>
        <div class="w-[84px] font-mono text-[12px]">
          <span class="block text-gold">{{ state.bet[p] ? `● ${state.bet[p]}` : '' }}</span>
          <span class="block" :class="state.turn === p && !state.over ? 'text-teal' : 'text-muted'">{{ last(p) || (state.turn === p && !state.over ? 'le toca' : '') }}</span>
          <span v-if="(p === me || open) && state.kind === 'holdem'" class="block text-[11px] text-muted">{{ made(state, p) }}</span>
        </div>
      </div>
      <div class="order-2 flex flex-col items-center gap-2">
        <div v-if="slots.length" class="flex gap-1.5">
          <span v-for="(c, k) in slots" :key="`${k}-${c}`" class="pcard" :class="c === undefined ? 'empty' : face(c).red ? 'text-[#c62828]' : 'text-[#14201b]'"><template v-if="c !== undefined"><b>{{ face(c).rank }}</b><i>{{ face(c).suit }}</i></template></span>
        </div>
        <span class="rounded-full bg-bg/70 px-3 py-1 font-mono text-[13px]">Pozo <b class="text-gold">{{ pot(state) }}</b><span v-if="state.kind === 'holdem'" class="text-muted"> · {{ STREETS[state.street] }}</span></span>
      </div>
    </div>
    <p v-if="result" class="text-center text-lg font-bold" :class="net(state, me) > 0 ? 'text-teal' : net(state, me) < 0 ? 'text-red' : ''" role="status">{{ result }}</p>
    <div v-else-if="interactive" class="flex flex-wrap items-center justify-center gap-2">
      <button v-for="b in buttons" :key="b.a" :class="b.a === 'raise' ? 'btn-primary' : 'btn-ghost'" @click="emit('move', { a: b.a })">{{ b.text }}</button>
      <span v-if="debt(state) > 0" class="w-full text-center font-mono text-[12px] text-muted">Pagar {{ debt(state) }} para ganar {{ pot(state) }}: necesitas {{ Math.round(potOdds(state) * 100) }} % de ganar</span>
    </div>
  </div>
</template>

<style scoped>
.felt { background: radial-gradient(ellipse at 50% 45%, #1d5a40, #0e2f22 75%); }
.pcard { display: flex; height: 62px; width: 44px; flex-direction: column; align-items: center; justify-content: center; border-radius: 7px; background: #fbfdf8; line-height: 1; box-shadow: 0 3px 8px rgba(0, 0, 0, .4); animation: deal .28s ease-out backwards; }
.pcard b { font-size: 21px; }
.pcard i { font-size: 19px; font-style: normal; }
.back { background: repeating-linear-gradient(45deg, #3f6212 0 5px, #1a2e05 5px 10px); border: 3px solid #fbfdf8; }
.empty { background: rgba(0, 0, 0, .2); border: 1px dashed rgba(255, 255, 255, .2); box-shadow: none; animation: none; }
.win { box-shadow: 0 0 0 3px #a3e635, 0 0 18px rgba(163, 230, 53, .6); }
@keyframes deal { from { opacity: 0; transform: translateY(-16px) rotate(-6deg); } }
@media (prefers-reduced-motion: reduce) { .pcard { animation: none; } }
</style>

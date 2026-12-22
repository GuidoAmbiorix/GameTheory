<script setup lang="ts">
import { computed, ref } from 'vue'
import { ROUNDS, auctionLevel, auctionStars, lot, profit, reference, type Lot } from '../logic/auction'
import type { GymResult } from '../records'

const props = defineProps<{ level: number }>()
const emit = defineEmits<{ (e: 'finished', r: GymResult): void }>()
const { rivals, error } = auctionLevel(props.level)

const phase = ref<'intro' | 'bid' | 'show' | 'end'>('intro')
const n = ref(0)
const now = ref<Lot | null>(null)
const bid = ref(0)
const total = ref(0)
const refTotal = ref(0)
const wins = ref(0)
const cursed = ref(0)
const gain = computed(() => (now.value ? profit(now.value, bid.value) : 0))
const won = computed(() => !!now.value && bid.value > Math.max(...now.value.bids))
const rows = computed(() => (now.value ? [{ who: 'Tú', s: now.value.mine, b: bid.value }, ...now.value.others.map((s, k) => ({ who: `Rival ${k + 1}`, s, b: now.value!.bids[k] }))].sort((a, b) => b.b - a.b) : []))
const signed = (x: number) => (x > 0 ? `+${x}` : String(x).replace('-', '−'))

function next() {
  if (n.value === ROUNDS) {
    phase.value = 'end'
    emit('finished', { stars: auctionStars(total.value, refTotal.value), score: total.value, data: { wins: wins.value, cursed: cursed.value } })
    return
  }
  n.value++
  now.value = lot(props.level)
  bid.value = now.value.mine
  phase.value = 'bid'
}
function send(b: number) {
  bid.value = b
  total.value += gain.value
  refTotal.value += reference(now.value!, props.level)
  if (won.value) {
    wins.value++
    if (gain.value < 0) cursed.value++
  }
  phase.value = 'show'
}
</script>

<template>
  <div class="card flex flex-col gap-4 !p-5">
    <template v-if="phase === 'intro'">
      <p>Se subasta un cofre cuyo valor es el mismo para todos, pero nadie lo conoce. Cada uno recibe una estimación que puede fallar hasta <b class="text-teal">{{ error }}</b> por arriba o por abajo.</p>
      <p>Todos ofertan a la vez y en secreto. La oferta más alta se lleva el cofre y la paga. Tu ganancia es el valor real menos tu oferta: puede ser negativa.</p>
      <p class="text-[15px] text-muted">{{ ROUNDS }} cofres contra {{ rivals }} {{ rivals === 1 ? 'rival' : 'rivales' }}. Pasas el nivel si terminas con ganancia; más estrellas si te acercas a un ofertante prudente que ve lo mismo que tú.</p>
      <button class="btn-primary self-start" @click="next">Empezar</button>
    </template>
    <template v-else>
      <div class="flex flex-wrap gap-4 font-mono text-[13px] text-muted"><span>Cofre <b class="text-ink">{{ n }} / {{ ROUNDS }}</b></span><span>Ganancia <b :class="total > 0 ? 'text-teal' : total < 0 ? 'text-red' : 'text-ink'">{{ signed(total) }}</b></span><span>Ganados <b class="text-ink">{{ wins }}</b></span></div>
      <template v-if="phase === 'bid' && now">
        <p>Tu estimación: <b class="text-3xl text-gold">{{ now.mine }}</b></p>
        <p class="text-[15px] text-muted">El valor real está entre {{ now.mine - error }} y {{ now.mine + error }}.</p>
        <label class="flex flex-col gap-2">Tu oferta: <b class="font-mono text-2xl text-teal">{{ bid }}</b>
          <input v-model.number="bid" type="range" :min="Math.max(1, now.mine - error * 2)" :max="now.mine + error" class="w-full accent-[#a3e635]" />
        </label>
        <div class="flex flex-wrap gap-2"><button class="btn-primary" @click="send(bid)">Ofertar {{ bid }}</button><button class="btn-ghost" @click="send(0)">No participar</button></div>
      </template>
      <template v-else-if="phase === 'show' && now">
        <p class="text-xl font-bold">Valía {{ now.value }}. <span :class="gain > 0 ? 'text-teal' : gain < 0 ? 'text-red' : 'text-muted'">{{ won ? `Lo ganaste: ${signed(gain)}` : 'Se lo llevó otro' }}</span></p>
        <table class="w-full text-left text-[15px]">
          <thead class="font-mono text-[12px] text-muted"><tr><th class="py-1">Quién</th><th>Estimó</th><th>Ofertó</th></tr></thead>
          <tbody><tr v-for="(r, k) in rows" :key="r.who" class="border-t border-line" :class="k === 0 ? 'font-bold text-gold' : ''"><td class="py-1.5">{{ r.who }}</td><td>{{ r.s }} <span class="font-mono text-[12px] text-muted">({{ signed(r.s - now.value) }})</span></td><td>{{ r.b || '—' }}</td></tr></tbody>
        </table>
        <p v-if="won && gain < 0" class="rounded-xl bg-gold-soft p-3 text-[15px]">{{ now.mine > Math.max(...now.others) ? 'Maldición del ganador: tu estimación era la más optimista de todas. Ganar ya era una mala noticia sobre el valor.' : 'No tenías la estimación más alta: ganaste porque los demás recortaron la suya y tú menos que ellos.' }}</p>
        <button class="btn-primary self-start" @click="next">{{ n === ROUNDS ? 'Ver resultado' : 'Siguiente cofre' }}</button>
      </template>
      <template v-else>
        <h2 class="text-2xl font-bold">Ganancia total: {{ signed(total) }}</h2>
        <p>Un ofertante que siempre resta {{ error }} a su estimación habría hecho {{ signed(refTotal) }} con los mismos cofres.</p>
        <p>{{ cursed ? `En ${cursed} de tus ${wins} victorias pagaste más de lo que valía. Resta más: supón que tu estimación es la más alta de la sala y corrige antes de ofertar.` : wins ? 'Nunca pagaste de más. Prueba si puedes recortar un poco menos sin perder dinero.' : 'No ganaste ningún cofre: recortaste demasiado. Acércate a tu estimación menos el margen de error.' }}</p>
      </template>
    </template>
  </div>
</template>

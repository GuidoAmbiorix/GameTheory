<script setup lang="ts">
import { computed, ref } from 'vue'
import { IconVolume } from '@tabler/icons-vue'
import type { Course } from '../course'
import type { Card } from '../srs'
import { hasVoice, speak } from '../speak'
import { prices, priceStars } from './logic'

const props = defineProps<{ course: Course; pool: Card[] }>()
const emit = defineEmits<{ (e: 'end', stars: number): void }>()
const all = prices()
const i = ref(0)
const paid = ref<number | null>(null)
const heard = ref(false)
const voice = computed(() => hasVoice(props.course.voice))
const money = (n: number) => `${n.toLocaleString('es')} ${props.course.unit}`

function hear() {
  heard.value = true
  speak(`${all[i.value]}${props.course.unit}`, props.course.voice, 0.85)
}
function buy() {
  paid.value = all[i.value]
  emit('end', priceStars(all, paid.value))
}
function pass() {
  i.value++
  heard.value = false
}
</script>

<template>
  <p v-if="!voice" class="soft-box bg-surface">Este juego es de oído: necesita la voz en {{ course.name.toLowerCase() }}.</p>
  <section v-else class="flex flex-col gap-5">
    <p>Seis puestos venden el mismo recuerdo. Escucha cada precio y busca el más barato. Si pasas, ese puesto se pierde.</p>
    <div v-if="paid === null" class="card flex flex-col items-center gap-4 !p-6">
      <h2 class="text-2xl">Puesto {{ i + 1 }} de {{ all.length }}</h2>
      <button type="button" class="btn-ghost !px-6 !py-4 text-lg" @click="hear"><IconVolume :size="24" />{{ heard ? 'Oír otra vez' : 'Oír el precio' }}</button>
      <div class="flex gap-2"><button type="button" class="btn-primary" :disabled="!heard" @click="buy">Lo compro</button><button v-if="i < all.length - 1" type="button" class="btn-ghost" :disabled="!heard" @click="pass">Paso</button></div>
    </div>
    <div v-else class="flex flex-col" role="status">
      <h2 class="mb-2 text-xl">Pagaste {{ money(paid) }}</h2>
      <p v-for="(p, k) in all" :key="k" class="flex justify-between border-t border-line py-2 tabular-nums" :class="p === paid ? 'font-bold text-teal' : ''"><span>Puesto {{ k + 1 }}</span><span>{{ money(p) }}</span></p>
    </div>
  </section>
</template>

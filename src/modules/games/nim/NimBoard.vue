<script setup lang="ts">
import { computed, ref } from 'vue'
import { HEAP_NAMES, nimSum, type NimMove, type NimState } from './rules'

const props = withDefaults(defineProps<{ state: NimState; interactive?: boolean; names?: [string, string] }>(), {
  names: () => ['Jugador 1', 'Jugador 2'],
})
const emit = defineEmits<{ (e: 'move', m: NimMove): void }>()

const hover = ref<{ heap: number; from: number } | null>(null)
const showBits = ref(false)
const width = computed(() => Math.max(3, ...props.state.heaps.map((h) => h.toString(2).length)))
const bits = (n: number) => n.toString(2).padStart(width.value, '0')
const sum = computed(() => nimSum(props.state.heaps))

function pick(heap: number, k: number) {
  if (!props.interactive) return
  hover.value = null
  emit('move', { heap, take: props.state.heaps[heap] - k })
}
const marked = (heap: number, k: number) => hover.value?.heap === heap && k >= hover.value.from
</script>

<template>
  <div class="flex w-full max-w-xl flex-col gap-4">
    <div class="flex items-center justify-between font-mono text-[12px]">
      <span class="text-muted">Turno: <b class="text-teal">{{ names[state.turn] }}</b></span>
      <button type="button" class="rounded border border-line px-2 py-0.5 text-muted hover:border-teal hover:text-teal" @click="showBits = !showBits">
        {{ showBits ? 'ocultar binario' : 'ver binario' }}
      </button>
    </div>
    <div class="flex flex-col gap-3">
      <div v-for="(h, heap) in state.heaps" :key="heap" class="flex items-center gap-3">
        <span class="w-6 flex-none font-mono text-[13px] font-bold text-muted">{{ HEAP_NAMES[heap] }}</span>
        <div class="flex min-h-[44px] flex-1 flex-wrap items-center gap-1.5" @mouseleave="hover = null">
          <button
            v-for="k in h"
            :key="k"
            type="button"
            class="h-11 w-3.5 rounded-full transition sm:w-4"
            :class="[
              marked(heap, k - 1) ? 'scale-95 bg-red/80 shadow-[0_0_10px_rgba(248,113,113,.5)]' : 'bg-teal shadow-[0_0_8px_rgba(163,230,53,.35)]',
              interactive ? 'cursor-pointer' : 'cursor-default',
            ]"
            :disabled="!interactive"
            :aria-label="`Quitar ${h - k + 1} de ${HEAP_NAMES[heap]}`"
            @mouseenter="interactive && (hover = { heap, from: k - 1 })"
            @focus="interactive && (hover = { heap, from: k - 1 })"
            @click="pick(heap, k - 1)"
          ></button>
          <span v-if="h === 0" class="font-mono text-[12px] text-line">vacío</span>
        </div>
        <span class="w-6 flex-none text-right font-mono text-[13px]">{{ h }}</span>
      </div>
    </div>
    <p v-if="interactive" class="font-mono text-[12px] text-muted">Toca una ficha: se quitan esa y todas las de su derecha.</p>
    <div v-if="showBits" class="self-start rounded-lg border border-line bg-bg px-4 py-3 font-mono text-[14px]">
      <div v-for="(h, heap) in state.heaps" :key="heap" class="flex gap-4"><span class="w-4 text-muted">{{ HEAP_NAMES[heap] }}</span><span class="tracking-[0.3em]">{{ bits(h) }}</span><span class="text-muted">{{ h }}</span></div>
      <div class="mt-1 flex gap-4 border-t border-line pt-1" :class="sum === 0 ? 'text-red' : 'text-teal'">
        <span class="w-4">⊕</span><span class="tracking-[0.3em]">{{ bits(sum) }}</span><span>{{ sum === 0 ? 'P: pierde quien mueve' : 'N: hay jugada ganadora' }}</span>
      </div>
    </div>
  </div>
</template>

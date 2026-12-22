<script setup lang="ts">
import { SEAT_COUNT, type SeatStatus, type TableSeat } from '../types'

/** `mine` marca tu silla; `picked` es la seleccionada. */
const props = defineProps<{ seats: (TableSeat & { status?: SeatStatus })[]; picked?: number; mine?: number }>()
const emit = defineEmits<{ pick: [seat: number] }>()

// La silla 1 es la cabecera: arriba, y el resto en el sentido del reloj.
const ring = Array.from({ length: SEAT_COUNT }, (_, i) => {
  const a = -Math.PI / 2 + (i * 2 * Math.PI) / SEAT_COUNT
  return { n: i + 1, left: `${50 + 41 * Math.cos(a)}%`, top: `${50 + 41 * Math.sin(a)}%` }
})
const at = (n: number) => props.seats.find((s) => s.seat === n)
</script>

<template>
  <div class="relative mx-auto aspect-square w-full max-w-[440px]" role="group" aria-label="Sillas de la mesa">
    <div class="table absolute inset-[23%] grid place-items-center rounded-full border border-teal/60 text-center">
      <span class="font-display text-[clamp(20px,5vw,28px)]">{{ seats.length }} de {{ SEAT_COUNT }}</span>
    </div>
    <button
      v-for="s in ring"
      :key="s.n"
      class="absolute grid h-[18%] w-[18%] -translate-x-1/2 -translate-y-1/2 place-content-center overflow-hidden rounded-full border-2 px-1 text-center transition"
      :class="[
        at(s.n) ? (at(s.n)?.status === 'suspended' ? 'border-red/60 bg-red-soft text-muted' : 'border-teal bg-teal-soft text-ink') : 'border-dashed border-line bg-surface text-muted hover:border-teal/60',
        mine === s.n ? '!bg-teal !text-bg' : '',
        picked === s.n ? 'ring-2 ring-ink ring-offset-2 ring-offset-bg' : '',
      ]"
      :style="{ left: s.left, top: s.top }"
      :aria-pressed="picked === s.n"
      :aria-label="`Silla ${s.n}: ${at(s.n)?.name ?? 'vacía'}`"
      @click="emit('pick', s.n)"
    >
      <span class="text-[13px] leading-tight opacity-75">{{ s.n }}</span>
      <span class="max-w-full truncate text-[clamp(11px,3vw,14px)] font-semibold leading-tight">{{ at(s.n)?.name.split(' ')[0] ?? 'Libre' }}</span>
      <span v-if="mine === s.n" class="text-[12px] leading-tight">Tú</span>
    </button>
  </div>
</template>

<style scoped>
.table { background: radial-gradient(circle at 50% 35%, #3a1814, #1a0d0b 75%); }
</style>

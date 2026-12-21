<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import { useLockStore } from '@/stores/lock'

const MAX = 12
const lock = useLockStore()
const code = ref('')
const status = ref<'idle' | 'bad' | 'ok'>('idle')
const busy = ref(false)
const input = ref<HTMLInputElement>()

// Teclado como matriz de pagos: filas J1–J4, columnas A–C. Cada celda lleva su pago decorativo.
const rows = [
  { name: 'J1', cells: [{ k: '1', pay: '3,3' }, { k: '2', pay: '0,5' }, { k: '3', pay: '5,0' }] },
  { name: 'J2', cells: [{ k: '4', pay: '1,1' }, { k: '5', pay: '2,2' }, { k: '6', pay: '4,1' }] },
  { name: 'J3', cells: [{ k: '7', pay: '1,4' }, { k: '8', pay: '2,0' }, { k: '9', pay: '0,2' }] },
  { name: 'J4', cells: [{ k: '⌫', pay: 'undo' }, { k: '0', pay: '0,0' }, { k: '⏎', pay: 'nash' }] },
]

const shown = computed(() => (code.value ? '•'.repeat(code.value.length) : '______'))
const statusText = computed(() =>
  status.value === 'bad' ? 'SIN EQUILIBRIO' : status.value === 'ok' ? 'EQUILIBRIO ✓' : `${code.value.length}/${MAX}`,
)

onMounted(() => input.value?.focus())

function press(k: string) {
  if (busy.value) return
  if (k === '⌫') return erase()
  if (k === '⏎') return submit()
  if (code.value.length >= MAX) return
  status.value = 'idle'
  code.value += k
  input.value?.focus()
}

function erase() {
  status.value = 'idle'
  code.value = code.value.slice(0, -1)
  input.value?.focus()
}

function onInput() {
  status.value = 'idle'
  code.value = code.value.replace(/\D/g, '').slice(0, MAX)
}

async function submit() {
  if (!code.value || busy.value) return
  busy.value = true
  const ok = await lock.tryUnlock(code.value)
  busy.value = false
  if (ok) {
    status.value = 'ok'
    return
  }
  status.value = 'bad'
  code.value = ''
  await nextTick()
  input.value?.focus()
}

function cellClass(k: string) {
  if (k === '⏎') return 'border-[#d9f99d] bg-teal text-bg shadow-[0_0_18px_rgba(163,230,53,.45)]'
  if (k === '⌫') return 'border-[#3f2424] bg-[#1a1212] text-[#fca5a5]'
  return 'border-line bg-surface text-ink hover:border-teal/60'
}
</script>

<template>
  <div class="relative grid min-h-screen place-items-center overflow-hidden px-4 py-8" @click="input?.focus()">
    <div class="scan pointer-events-none absolute inset-x-0 h-32" aria-hidden="true"></div>

    <form class="relative flex w-full max-w-[420px] flex-col gap-5" @submit.prevent="submit">
      <div class="flex items-center gap-2.5 font-mono text-[12px] text-[#84cc16]">
        <span class="h-2 w-2 rounded-full bg-teal shadow-[0_0_10px_#a3e635]"></span>
        <span>JUGADOR 1 · CONECTADO</span>
        <span class="ml-auto text-[#52525b]">v2.0</span>
      </div>

      <div class="mt-2 flex flex-col gap-2">
        <p class="font-mono text-[12px] text-[#a1a1aa]">// elige tu estrategia</p>
        <h1 class="text-[40px] font-bold leading-[1.05] tracking-[-1px] text-white">Game<br /><span class="text-teal">Theory</span></h1>
      </div>

      <label
        class="relative flex items-center gap-2.5 rounded-[14px] border bg-surface px-4 py-3.5 font-mono text-[22px] font-bold tracking-[6px] transition"
        :class="[
          status === 'bad' ? 'border-red shadow-[0_0_0_4px_rgba(248,113,113,.15)]' : status === 'ok' ? 'border-teal shadow-[0_0_0_4px_rgba(163,230,53,.18)]' : 'border-line',
          status === 'bad' ? 'shake' : '',
        ]"
      >
        <span class="text-[14px] tracking-normal text-[#52525b]">&gt;</span>
        <span class="min-w-0 truncate">{{ shown }}</span>
        <span class="blink h-6 w-3 flex-none bg-teal"></span>
        <span class="ml-auto flex-none text-[11px] tracking-[1px]" :class="status === 'bad' ? 'text-red' : status === 'ok' ? 'text-teal' : 'text-[#71717a]'">
          {{ busy ? '...' : statusText }}
        </span>
        <input
          ref="input"
          v-model="code"
          class="absolute inset-0 opacity-0"
          type="password"
          inputmode="none"
          autocomplete="current-password"
          aria-label="Código de acceso"
          @input="onInput"
          @keydown.backspace.prevent="erase"
        />
      </label>

      <div class="grid grid-cols-[34px_repeat(3,minmax(0,1fr))] items-center gap-2 font-mono text-[11px] text-[#71717a]">
        <span></span><span class="text-center">A</span><span class="text-center">B</span><span class="text-center">C</span>
      </div>
      <div class="-mt-3 flex flex-col gap-2">
        <div v-for="r in rows" :key="r.name" class="grid grid-cols-[34px_repeat(3,minmax(0,1fr))] items-center gap-2">
          <span class="font-mono text-[11px] text-[#71717a]">{{ r.name }}</span>
          <button
            v-for="c in r.cells"
            :key="c.k"
            type="button"
            class="flex h-[64px] select-none flex-col items-center justify-center gap-0.5 rounded-xl border transition active:scale-95 sm:h-[70px]"
            :class="cellClass(c.k)"
            :aria-label="c.k === '⌫' ? 'Borrar' : c.k === '⏎' ? 'Entrar' : c.k"
            @click.stop="press(c.k)"
          >
            <span class="text-[26px] font-bold leading-none">{{ c.k }}</span>
            <span class="font-mono text-[9px] opacity-55">{{ c.pay }}</span>
          </button>
        </div>
      </div>

      <p class="mt-2 text-center font-mono text-[11px] text-[#52525b]">cada celda es una jugada · el equilibrio te deja entrar</p>
    </form>
  </div>
</template>

<style scoped>
.scan {
  top: 0;
  background: linear-gradient(180deg, transparent, rgba(163, 230, 53, 0.07), transparent);
  animation: scan 5s linear infinite;
}
@keyframes scan { from { transform: translateY(-100%); } to { transform: translateY(100vh); } }
.blink { animation: blink 1s steps(1) infinite; }
@keyframes blink { 50% { opacity: 0; } }
.shake { animation: shake 0.4s; }
@keyframes shake { 20%, 60% { transform: translateX(-6px); } 40%, 80% { transform: translateX(6px); } }
</style>

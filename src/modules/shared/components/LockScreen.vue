<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import { IconBackspace, IconChessKnight, IconLoader2, IconArrowRight } from '@tabler/icons-vue'
import { useLockStore } from '@/stores/lock'

const MAX = 12
const lock = useLockStore()
const code = ref('')
const error = ref(false)
const shake = ref(false)
const busy = ref(false)
const input = ref<HTMLInputElement>()

// Puntos visibles: tantos como dígitos escritos, con un mínimo de 4 huecos vacíos.
const slots = computed(() => Math.max(4, code.value.length))
const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9']

onMounted(() => input.value?.focus())

function press(d: string) {
  if (busy.value || code.value.length >= MAX) return
  error.value = false
  code.value += d
  input.value?.focus()
}

function erase() {
  error.value = false
  code.value = code.value.slice(0, -1)
  input.value?.focus()
}

function onInput() {
  error.value = false
  code.value = code.value.replace(/\D/g, '').slice(0, MAX)
}

async function submit() {
  if (!code.value || busy.value) return
  busy.value = true
  const ok = await lock.tryUnlock(code.value)
  busy.value = false
  if (!ok) {
    error.value = true
    shake.value = true
    code.value = ''
    setTimeout(() => (shake.value = false), 450)
    await nextTick()
    input.value?.focus()
  }
}
</script>

<template>
  <div class="lock-bg relative grid min-h-screen place-items-center overflow-hidden px-4 py-10">
    <div class="blob left-[-10%] top-[-10%] bg-violet" aria-hidden="true"></div>
    <div class="blob bottom-[-15%] right-[-10%] bg-teal" aria-hidden="true"></div>

    <form
      class="relative flex w-full max-w-sm flex-col items-center gap-6 rounded-3xl border border-line/60 bg-surface/70 px-6 py-9 text-center shadow-2xl shadow-violet/10 backdrop-blur-xl sm:px-8"
      @submit.prevent="submit"
    >
      <span class="grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-violet to-teal text-white shadow-lg shadow-violet/30">
        <IconChessKnight :size="32" stroke-width="1.75" />
      </span>

      <div class="flex flex-col gap-1">
        <h1 class="text-[28px] font-extrabold tracking-tight">Game Theory</h1>
        <p class="text-[15px] text-muted">Ingresa tu código de acceso</p>
      </div>

      <label class="relative w-full cursor-text" :class="{ shake }">
        <span class="sr-only">Código de acceso</span>
        <input
          ref="input"
          v-model="code"
          type="password"
          inputmode="none"
          autocomplete="off"
          :maxlength="MAX"
          class="absolute inset-0 h-full w-full cursor-text opacity-0"
          :aria-invalid="error"
          @input="onInput"
        />
        <span class="flex min-h-[44px] flex-wrap items-center justify-center gap-3" aria-hidden="true">
          <span
            v-for="i in slots"
            :key="i"
            class="h-3.5 w-3.5 rounded-full transition-all duration-200"
            :class="
              error
                ? 'bg-red'
                : i <= code.length
                  ? 'scale-110 bg-violet shadow-[0_0_0_4px] shadow-violet/20'
                  : 'border-2 border-line bg-transparent'
            "
          ></span>
        </span>
      </label>

      <p class="-mt-3 h-5 text-sm font-semibold text-red" role="alert">{{ error ? 'Código incorrecto, intenta de nuevo' : '' }}</p>

      <div class="grid w-full grid-cols-3 gap-3">
        <button v-for="k in keys" :key="k" type="button" class="key" @click="press(k)">{{ k }}</button>
        <button type="button" class="key key-soft" aria-label="Borrar" :disabled="!code" @click="erase">
          <IconBackspace :size="24" />
        </button>
        <button type="button" class="key" @click="press('0')">0</button>
        <button type="submit" class="key key-go" aria-label="Entrar" :disabled="busy || !code">
          <IconLoader2 v-if="busy" :size="24" class="animate-spin" />
          <IconArrowRight v-else :size="24" />
        </button>
      </div>
    </form>
  </div>
</template>

<style scoped>
.lock-bg {
  background:
    radial-gradient(1200px 600px at 10% 0%, rgb(var(--gt-violet) / 0.12), transparent 60%),
    radial-gradient(900px 500px at 100% 100%, rgb(var(--gt-teal) / 0.12), transparent 60%),
    rgb(var(--gt-bg));
}
.blob {
  position: absolute;
  height: 22rem;
  width: 22rem;
  border-radius: 9999px;
  opacity: 0.18;
  filter: blur(80px);
  pointer-events: none;
}
.key {
  @apply grid h-16 place-items-center rounded-2xl border border-line/70 bg-bg/70 font-display text-2xl font-bold text-ink transition
    hover:border-violet/50 hover:bg-violet-soft active:scale-95 disabled:cursor-default disabled:opacity-40 disabled:hover:border-line/70 disabled:hover:bg-bg/70;
}
.key-soft {
  @apply text-muted;
}
.key-go {
  @apply border-transparent bg-gradient-to-br from-violet to-teal text-white shadow-lg shadow-violet/25 hover:bg-violet-soft hover:brightness-110
    disabled:shadow-none disabled:hover:bg-transparent;
}
.shake {
  animation: shake 0.45s ease-in-out;
}
@keyframes shake {
  0%, 100% { transform: translateX(0); }
  20%, 60% { transform: translateX(-8px); }
  40%, 80% { transform: translateX(8px); }
}
@media (prefers-reduced-motion: reduce) {
  .shake { animation: none; }
  .key { transition: none; }
}
</style>

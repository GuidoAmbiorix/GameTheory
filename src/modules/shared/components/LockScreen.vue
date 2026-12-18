<script setup lang="ts">
import { nextTick, onMounted, ref } from 'vue'
import { IconLock } from '@tabler/icons-vue'
import { useLockStore } from '@/stores/lock'

const lock = useLockStore()
const code = ref('')
const error = ref(false)
const busy = ref(false)
const input = ref<HTMLInputElement>()

onMounted(() => input.value?.focus())

async function submit() {
  if (!code.value || busy.value) return
  busy.value = true
  const ok = await lock.tryUnlock(code.value)
  busy.value = false
  if (!ok) {
    error.value = true
    code.value = ''
    await nextTick()
    input.value?.focus()
  }
}
</script>

<template>
  <div class="grid min-h-screen place-items-center px-4">
    <form class="card flex w-full max-w-sm flex-col items-center gap-5 !p-8 text-center" @submit.prevent="submit">
      <span class="grid h-14 w-14 place-items-center rounded-full bg-violet-soft text-violet"><IconLock :size="28" /></span>
      <div class="flex flex-col gap-1">
        <h1 class="text-2xl font-extrabold">Game Theory</h1>
        <p class="text-muted">Ingresa tu código de acceso</p>
      </div>
      <input
        ref="input"
        v-model="code"
        type="password"
        inputmode="numeric"
        autocomplete="off"
        maxlength="12"
        aria-label="Código de acceso"
        class="w-full rounded-xl border border-line bg-bg px-4 py-3 text-center font-mono text-2xl tracking-[0.5em] outline-none focus:border-violet"
        @input="error = false"
      />
      <p v-if="error" class="text-sm text-red" role="alert">Código incorrecto</p>
      <button type="submit" class="btn-primary w-full justify-center" :disabled="busy || !code">Entrar</button>
    </form>
  </div>
</template>

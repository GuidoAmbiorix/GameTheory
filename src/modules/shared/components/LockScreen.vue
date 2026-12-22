<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import { useMemberStore } from '@/stores/member'
import SealMark from './SealMark.vue'

const member = useMemberStore()
const key = ref('')
const error = ref('')
const busy = ref(false)
const input = ref<HTMLInputElement>()

const oldCode = computed(() => /^\s*GT/i.test(key.value))
onMounted(() => input.value?.focus())

async function submit() {
  if (!key.value.trim() || busy.value || oldCode.value) return
  busy.value = true
  error.value = (await member.enter(key.value)) ?? ''
  busy.value = false
  if (error.value) {
    await nextTick()
    input.value?.select()
  }
}
</script>

<template>
  <div class="door grid min-h-screen place-items-center px-5 py-8">
    <form class="flex w-full max-w-[360px] flex-col items-center gap-6 text-center" @submit.prevent="submit">
      <SealMark :size="118" class="text-teal" />
      <h1 class="text-[clamp(36px,11vw,46px)] leading-[1.08]">Una guía para la acción</h1>
      <div class="flex w-full flex-col gap-3">
        <label for="clave" class="text-[15px] text-muted">Escribe tu clave personal</label>
        <input
          id="clave"
          ref="input"
          v-model="key"
          class="field !py-3 text-center text-[19px] uppercase tracking-wide"
          placeholder="MESA-XXXX-XXXX-XXXX"
          autocomplete="off"
          autocapitalize="characters"
          spellcheck="false"
          aria-describedby="aviso"
          @input="error = ''"
        />
        <p id="aviso" class="min-h-[22px] text-[15px]" :class="error ? 'text-red' : 'text-muted'" role="status">
          <template v-if="oldCode">Ese es tu código de progreso. Entra con tu clave de silla y luego tráelo desde «Mi silla».</template>
          <template v-else>{{ busy ? 'Comprobando…' : error }}</template>
        </p>
        <button class="btn-primary justify-center !py-3" :disabled="busy || oldCode || !key.trim()">Sentarme a la mesa</button>
      </div>
      <p class="text-[14.5px] text-muted">La clave te la da el administrador. <RouterLink to="/admin" class="text-teal underline underline-offset-4">Soy el administrador</RouterLink></p>
    </form>
  </div>
</template>

<style scoped>
.door { background: radial-gradient(120% 60% at 50% 0, #33130f 0, #120a08 55%, rgb(var(--gt-bg)) 100%); }
</style>

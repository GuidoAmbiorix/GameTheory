<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Choice, Panel } from '../comic'
import type { Letter } from '../course'
import { shuffle } from '../games/logic'
import { speak } from '../speak'
import TraceLetter from './TraceLetter.vue'

// Los momentos en que la historia espera por ti: trazar una letra, leer una palabra o decidir.
const props = defineProps<{ panel: Panel; letters: Letter[]; rule: string[]; lang: string; passed: boolean; chosen: Choice | null }>()
const emit = defineEmits<{ (e: 'pass'): void; (e: 'miss', word: string): void; (e: 'choose', c: Choice): void }>()

const lit = ref(props.passed ? (props.panel.trace?.length ?? 0) : 0)
const info = (t: string) => props.letters.find((x) => x.t === t)
function traced(t: string) {
  speak(t, props.lang)
  lit.value++
  if (lit.value === props.panel.trace!.length) emit('pass')
}

const options = computed(() => (props.panel.read ? shuffle([props.panel.read.r!, ...props.panel.read.others]) : []))
const doubted = ref<string[]>([])
function read(o: string) {
  const w = props.panel.read!
  if (o === w.r) {
    speak(w.t, props.lang)
    return emit('pass')
  }
  doubted.value = [...doubted.value, o]
  emit('miss', w.t)
}
</script>

<template>
  <div class="flex flex-col items-center gap-4 px-5 py-9 text-center text-[#e9e4da]">
    <template v-if="panel.trace">
      <div v-for="t in passed ? panel.trace : panel.trace.slice(0, lit + 1)" :key="t" class="flex flex-col items-center gap-2">
        <span v-if="passed" class="text-6xl text-[#ff4a3a]" :lang="lang">{{ t }}</span>
        <TraceLetter v-else :letter="t" :lang="lang" @done="traced(t)" />
        <p><b class="text-2xl text-[#ff8a7c]">{{ info(t)?.r }}</b><span class="block max-w-[34ch] text-[15.5px] text-[#b9b0a3]">{{ info(t)?.hint }}</span></p>
      </div>
      <ul v-if="passed && rule.length" class="flex max-w-[420px] flex-wrap justify-center gap-x-6 gap-y-3" aria-label="Con la misma regla">
        <li v-for="t in rule" :key="t" class="flex flex-col items-center"><span class="text-4xl" :lang="lang">{{ t }}</span><span class="text-[#ff8a7c]">{{ info(t)?.r }}</span></li>
      </ul>
    </template>

    <template v-else-if="panel.read">
      <p class="text-[clamp(56px,18vw,92px)] font-semibold leading-tight" :class="passed ? 'burn text-[#ff4a3a]' : 'text-white/80'" :lang="lang">{{ panel.read.t }}</p>
      <p v-if="passed" role="status">{{ panel.read.es }}</p>
      <template v-else>
        <p>Léela sin dudar.</p>
        <div class="flex flex-wrap justify-center gap-3">
          <button v-for="o in options" :key="o" type="button" class="min-h-12 rounded-full border-2 border-[#d8382b] px-6 text-xl hover:bg-[#d8382b]/25 disabled:border-white/20 disabled:text-white/35" :disabled="doubted.includes(o)" @click="read(o)">{{ o }}</button>
        </div>
        <p role="status" class="min-h-[1.5em] text-[#ff9a8d]">{{ doubted.length ? 'Dudaste, y la palabra se apaga. Otra vez.' : '' }}</p>
      </template>
    </template>

    <template v-else-if="panel.choice">
      <template v-if="!chosen">
        <button v-for="c in panel.choice" :key="c.t" type="button" class="w-full max-w-[420px] rounded-[26px] border-2 border-[#d8382b] px-5 py-3 hover:bg-[#d8382b]/25" @click="emit('choose', c)">
          <span class="block text-3xl font-semibold" :lang="lang">{{ c.t }}</span><span class="block text-[15.5px] text-[#b9b0a3]">{{ c.es }}</span>
        </button>
      </template>
      <template v-else>
        <p class="text-4xl font-semibold text-[#ff4a3a]" :lang="lang">{{ chosen.t }}</p>
        <p class="max-w-[38ch] text-[17px]" role="status">{{ chosen.then }}</p>
      </template>
    </template>
  </div>
</template>

<style scoped>
.burn { text-shadow: 0 0 28px rgb(255 74 58 / 0.75); animation: burn 0.8s ease-out; }
@keyframes burn { from { transform: scale(1.35); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .burn { animation: none; } }
</style>

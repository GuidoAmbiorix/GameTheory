<script setup lang="ts">
import { ref, watch } from 'vue'
import type { Branch, Coaching } from './types'

const props = defineProps<{ branches: Branch[]; coaching: Coaching; verdict?: string }>()
/** Índice de la letra abierta, o -1 para el consejo final. */
const shown = ref<number | null>(null)
watch(() => props.coaching, () => (shown.value = null))
</script>

<template>
  <section class="card flex flex-col gap-3 !p-4" aria-label="Entrenador">
    <p class="text-[14px] text-muted">Responde cada pregunta en tu cabeza y toca la letra para comprobar.</p>
    <div class="grid gap-1.5" :class="branches.length === 5 ? 'grid-cols-5' : 'grid-cols-4'">
      <button v-for="(b, i) in branches" :key="b.letter" class="flex min-w-0 flex-col items-center rounded-xl border py-2" :class="shown === i ? 'border-teal bg-teal-soft' : 'border-line bg-bg hover:border-teal/60'" :aria-label="b.name" :aria-expanded="shown === i" @click="shown = shown === i ? null : i"><b class="text-xl leading-none text-teal">{{ b.letter }}</b><span class="mt-1 hidden max-w-full truncate text-[11px] sm:block">{{ b.name }}</span></button>
    </div>
    <div v-if="shown !== null && shown >= 0" class="rounded-xl bg-bg p-3 text-[15px]"><b>{{ branches[shown].question }}</b><ul class="mt-1 list-disc pl-5"><li v-for="x in coaching.looks[shown]" :key="x">{{ x }}</li></ul></div>
    <div v-if="shown === -1" class="rounded-xl bg-bg p-3 text-[15px]"><b>{{ coaching.verdict.title }}</b><p>{{ coaching.verdict.text }}</p></div>
    <button class="self-start font-mono text-[12px] text-teal underline" @click="shown = shown === -1 ? null : -1">{{ shown === -1 ? 'ocultar' : 'ya decidí: ver' }} {{ verdict ?? 'el consejo' }}</button>
  </section>
</template>

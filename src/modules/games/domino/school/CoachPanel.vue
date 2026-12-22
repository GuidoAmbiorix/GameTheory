<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { DState } from '../rules'
import { BRANCHES, type Letter } from './framework'
import { RUNGS, ladder } from './ladder'
import { look } from './coach'

const props = defineProps<{ state: DState }>()
const shown = ref<Letter | 'E' | null>(null)
watch(() => props.state, () => (shown.value = null))
const facts = computed(() => look(props.state))
const best = computed(() => ladder(props.state)[0])
</script>

<template>
  <section class="card flex flex-col gap-3 !p-4" aria-label="Entrenador COMPA">
    <p class="text-[14px] text-muted">Responde cada pregunta en tu cabeza y toca la letra para comprobar.</p>
    <div class="grid grid-cols-5 gap-1.5">
      <button v-for="b in BRANCHES" :key="b.letter" class="flex flex-col items-center rounded-xl border py-2" :class="shown === b.letter ? 'border-teal bg-teal-soft' : 'border-line bg-bg hover:border-teal/60'" :aria-expanded="shown === b.letter" @click="shown = shown === b.letter ? null : b.letter"><b class="text-xl leading-none text-teal">{{ b.letter }}</b><span class="mt-1 text-[11px] sm:text-[13px]">{{ b.name }}</span></button>
    </div>
    <template v-for="b in BRANCHES" :key="b.letter">
      <div v-if="shown === b.letter" class="rounded-xl bg-bg p-3 text-[15px]"><b>{{ b.question }}</b><ul class="mt-1 list-disc pl-5"><li v-for="x in facts[b.letter]" :key="x">{{ x }}</li></ul></div>
    </template>
    <div v-if="shown === 'E'" class="rounded-xl bg-bg p-3 text-[15px]">
      <template v-if="best?.rung <= 6"><b>Peldaño {{ best.rung }}: {{ RUNGS[best.rung - 1].q }}</b><p>La escalera elige {{ best.move!.tile.join('·') }}. Es una guía rápida: la revisión al final de la mano calcula más.</p></template>
      <p v-else>{{ best ? 'Tu única opción tranca la mano.' : 'No tienes jugada: pasa.' }}</p>
    </div>
    <button class="self-start font-mono text-[12px] text-teal underline" @click="shown = shown === 'E' ? null : 'E'">{{ shown === 'E' ? 'ocultar' : 'ya decidí: ver' }} la escalera</button>
  </section>
</template>

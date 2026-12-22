<script setup lang="ts">
import CoachPanel from './CoachPanel.vue'
import { schoolEntry, useSchool } from './registry'
import type { Coaching } from './types'

/** Entrenador de un juego. Sin `coaching` (turno ajeno o antes de empezar) solo muestra el interruptor. */
const props = defineProps<{ game: string; coaching?: Coaching | null; setup?: boolean }>()
const on = defineModel<boolean>({ required: true })
const { school } = useSchool(() => props.game)
const word = schoolEntry(props.game)?.word
</script>

<template>
  <div v-if="setup" class="flex flex-wrap items-center gap-x-5 gap-y-2 text-[15px]">
    <label class="flex items-center gap-2"><input v-model="on" type="checkbox" class="accent-[#d6a864]" /> Entrenador {{ word }} en cada turno</label>
    <RouterLink :to="`/juegos/${game}/escuela`" class="text-teal underline">Aprender desde cero</RouterLink>
  </div>
  <div v-else class="flex flex-col gap-2">
    <button class="self-end font-mono text-[12px] text-muted underline hover:text-teal" :aria-pressed="on" @click="on = !on">{{ on ? 'quitar' : 'poner' }} entrenador {{ word }}</button>
    <CoachPanel v-if="on && coaching && school" :branches="school.branches" :coaching="coaching" />
  </div>
</template>

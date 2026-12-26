<script setup lang="ts">
import { weekdayNames } from '../plan'

const model = defineModel<number[]>({ required: true })
const toggle = (d: number) => (model.value = model.value.includes(d) ? model.value.filter((x) => x !== d) : [...model.value, d])
</script>

<template>
  <div class="flex flex-wrap gap-1.5" role="group" aria-label="Días de la semana">
    <button v-for="d in [1, 2, 3, 4, 5, 6, 0]" :key="d" type="button" class="btn-ghost !px-2.5" :class="model.includes(d) ? '!border-teal !bg-teal-soft !text-teal' : ''" :aria-pressed="model.includes(d)" @click="toggle(d)">{{ weekdayNames[d] }}</button>
  </div>
</template>

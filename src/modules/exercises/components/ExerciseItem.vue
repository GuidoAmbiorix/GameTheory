<script setup lang="ts">
import { ref } from 'vue'
import type { Exercise } from '@/content/schema'

defineProps<{ exercise: Exercise; index: number; context?: string }>()
const open = ref(false)
</script>

<template>
  <div class="card flex flex-col gap-3">
    <div class="flex flex-wrap items-baseline justify-between gap-2">
      <span class="eyebrow">Ejercicio {{ index + 1 }}<template v-if="exercise.source"> · {{ exercise.source }}</template></span>
      <span v-if="context" class="font-mono text-xs text-muted">{{ context }}</span>
    </div>
    <p class="whitespace-pre-line">{{ exercise.statement }}</p>
    <button class="btn-ghost self-start" :aria-expanded="open" @click="open = !open">{{ open ? 'Ocultar solución' : 'Ver solución' }}</button>
    <ol v-if="open" class="flex list-none flex-col gap-2 p-0 [counter-reset:s]">
      <li v-for="(s, i) in exercise.solution" :key="i" class="grid gap-2.5 [grid-template-columns:28px_1fr]">
        <span class="grid h-[26px] w-[26px] place-items-center rounded-full bg-teal font-mono text-xs font-bold text-bg">{{ i + 1 }}</span>
        <span class="whitespace-pre-line">{{ s }}</span>
      </li>
    </ol>
  </div>
</template>

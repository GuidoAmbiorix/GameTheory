<script setup lang="ts">
import { computed } from 'vue'
import { schoolEntry } from './registry'

const props = defineProps<{ id: string }>()
const s = computed(() => schoolEntry(props.id))
</script>

<template>
  <RouterLink v-if="s" :to="`/juegos/${id}/escuela`" class="panel-hl flex flex-wrap items-center gap-x-4 gap-y-1 p-4 hover:border-teal"><b class="text-xl">Escuela: desde cero</b><span class="text-muted">{{ s.line }}</span><span class="ml-auto font-mono text-[12px] text-teal">método {{ s.word }} →</span></RouterLink>
</template>

<script setup lang="ts">
defineProps<{ pct: number; color?: string }>()
</script>

<template>
  <span class="block h-1.5 overflow-hidden rounded-full bg-line" role="progressbar" :aria-valuenow="pct" aria-valuemin="0" aria-valuemax="100">
    <span class="block h-full rounded-full transition-[width] duration-300" :class="color ?? 'bg-teal'" :style="{ width: pct + '%' }"></span>
  </span>
</template>

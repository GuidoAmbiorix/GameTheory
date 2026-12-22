<script setup lang="ts">
// Sello grabado: una roseta de elipses giradas alrededor de un rombo.
withDefaults(defineProps<{ size?: number; simple?: boolean }>(), { size: 132, simple: false })
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 132 132" fill="none" stroke="currentColor" aria-hidden="true">
    <circle cx="66" cy="66" r="63" :stroke-width="simple ? 5 : 1" />
    <circle v-if="!simple" cx="66" cy="66" r="58" stroke-width=".6" />
    <ellipse v-for="i in simple ? 4 : 18" :key="i" cx="66" cy="66" rx="55" ry="21" :stroke-width="simple ? 3.5 : 0.55" :transform="`rotate(${i * (simple ? 45 : 10)} 66 66)`" />
    <circle cx="66" cy="66" r="18" class="fill-bg" :stroke-width="simple ? 4 : 1" />
    <path d="M66 55l11 11-11 11-11-11z" :stroke-width="simple ? 5 : 1.4" />
  </svg>
</template>

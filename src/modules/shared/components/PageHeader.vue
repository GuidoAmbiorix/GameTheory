<script setup lang="ts">
defineProps<{ eyebrow?: string; title: string; lede?: string }>()
</script>

<template>
  <header class="flex flex-col gap-3">
    <span v-if="eyebrow" class="eyebrow">// {{ eyebrow }}</span>
    <h1 class="text-[clamp(28px,5vw,46px)] font-bold tracking-tight">{{ title }}</h1>
    <p v-if="lede" class="lede">{{ lede }}</p>
    <slot />
  </header>
</template>

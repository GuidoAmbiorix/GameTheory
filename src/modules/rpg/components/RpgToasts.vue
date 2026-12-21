<script setup lang="ts">
import { useCharacterStore } from '@/stores/character'

const store = useCharacterStore()
</script>

<template>
  <div class="pointer-events-none fixed inset-x-0 top-3 z-[60] flex flex-col items-center gap-2 px-4" aria-live="polite">
    <TransitionGroup name="toast">
      <div
        v-for="t in store.toasts"
        :key="t.id"
        class="pointer-events-auto flex w-full max-w-sm flex-col rounded-xl border border-teal/60 bg-surface/95 px-4 py-3 shadow-[0_0_30px_rgba(163,230,53,.25)] backdrop-blur"
      >
        <span class="font-mono text-[11px] uppercase tracking-[0.14em] text-teal">// logro desbloqueado</span>
        <span class="text-[17px] font-bold">{{ t.title }}</span>
        <span class="text-[14px] text-muted">{{ t.text }}</span>
      </div>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.toast-enter-active, .toast-leave-active { transition: all 0.35s ease; }
.toast-enter-from, .toast-leave-to { opacity: 0; transform: translateY(-12px) scale(0.97); }
</style>

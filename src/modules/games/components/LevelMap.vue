<script setup lang="ts">
import { IconLock } from '@tabler/icons-vue'
import type { Progress } from '../progress'

defineProps<{ count: number; progress: Progress; hint?: (level: number) => string }>()
const model = defineModel<number>({ required: true })
</script>

<template>
  <div class="flex flex-col gap-2">
    <div class="flex items-baseline justify-between font-mono text-[12px] text-muted"><span>Nivel {{ model }} de {{ count }}</span><span><span class="text-gold">★</span> {{ progress.total }} / {{ count * 3 }}</span></div>
    <ol class="flex flex-wrap gap-2">
      <li v-for="k in count" :key="k">
        <button
          class="flex h-[58px] w-[52px] flex-col items-center justify-center rounded-xl border transition"
          :class="[
            model === k ? 'border-teal bg-teal-soft text-teal shadow-[0_0_14px_rgba(163,230,53,.25)]' : k <= progress.open ? 'border-line bg-surface hover:border-teal/60' : 'cursor-not-allowed border-line/60 bg-bg text-muted/60',
          ]"
          :disabled="k > progress.open"
          :aria-current="model === k ? 'step' : undefined"
          :aria-label="k > progress.open ? `Nivel ${k}, bloqueado` : `Nivel ${k}, ${progress.stars.get(k) ?? 0} de 3 estrellas`"
          @click="model = k"
        >
          <IconLock v-if="k > progress.open" :size="18" />
          <template v-else>
            <span class="font-mono text-[18px] font-bold leading-tight">{{ k }}</span>
            <span class="text-[11px] leading-none tracking-tight"><span v-for="s in 3" :key="s" :class="s <= (progress.stars.get(k) ?? 0) ? 'text-gold' : 'text-line'">★</span></span>
          </template>
        </button>
      </li>
    </ol>
    <p v-if="hint" class="text-[14px] text-muted">{{ hint(model) }}</p>
  </div>
</template>

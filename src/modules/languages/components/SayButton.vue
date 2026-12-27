<script setup lang="ts">
import { IconVolume } from '@tabler/icons-vue'
import { canSay, speak } from '../speak'

defineProps<{ text: string; lang: string; slow?: boolean; label?: string }>()
</script>

<template>
  <button v-if="canSay(text, lang)" type="button" class="btn-ghost !px-3" :aria-label="label ? undefined : `Oír${slow ? ' despacio' : ''}`" @click.stop="speak(text, lang, slow ? 0.6 : undefined)">
    <IconVolume :size="18" /><template v-if="label">{{ label }}</template>
  </button>
</template>

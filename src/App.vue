<script setup lang="ts">
import { onMounted } from 'vue'
import { useBootStore } from '@/stores/boot'
import { useLayoutStore } from '@/stores/layout'
import AppError from '@/modules/shared/components/AppError.vue'
import LockScreen from '@/modules/shared/components/LockScreen.vue'
import { useLockStore } from '@/stores/lock'

const lock = useLockStore()
const boot = useBootStore()
useLayoutStore()
onMounted(() => boot.boot())
</script>

<template>
  <LockScreen v-if="!lock.unlocked" />
  <div v-else-if="boot.status === 'loading'" class="grid min-h-screen place-items-center">
    <div class="flex flex-col items-center gap-4">
      <span class="grid grid-cols-3 gap-1.5" aria-hidden="true">
        <i v-for="i in 9" :key="i" class="h-3 w-3 animate-pulse rounded-sm bg-teal" :style="{ animationDelay: `${(i % 3) * 150 + Math.floor((i - 1) / 3) * 150}ms` }"></i>
      </span>
      <p class="font-mono text-[13px] text-teal">&gt; cargando la biblioteca…</p>
    </div>
  </div>
  <AppError
    v-else-if="boot.status === 'error'"
    title="No se pudo cargar el contenido"
    :message="boot.error"
    @retry="boot.boot()"
    @rebuild="boot.boot(true)"
  />
  <RouterView v-else />
</template>

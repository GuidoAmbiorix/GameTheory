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
      <span class="grid grid-cols-2 gap-1.5 animate-pulse" aria-hidden="true">
        <i class="h-4 w-4 rounded-full bg-red"></i><i class="h-4 w-4 rounded-full bg-teal"></i>
        <i class="h-4 w-4 rounded-full bg-gold"></i><i class="h-4 w-4 rounded-full bg-violet"></i>
      </span>
      <p class="text-muted">Cargando la biblioteca…</p>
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

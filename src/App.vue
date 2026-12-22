<script setup lang="ts">
import { onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useBootStore } from '@/stores/boot'
import { useLayoutStore } from '@/stores/layout'
import AppError from '@/modules/shared/components/AppError.vue'
import LockScreen from '@/modules/shared/components/LockScreen.vue'
import SealMark from '@/modules/shared/components/SealMark.vue'
import { useMemberStore } from '@/stores/member'

const route = useRoute()
const member = useMemberStore()
const boot = useBootStore()
useLayoutStore()
onMounted(() => {
  boot.boot()
  member.check()
})
</script>

<template>
  <!-- El panel tiene su propia entrada -->
  <RouterView v-if="route.meta.open" />
  <LockScreen v-else-if="!member.me" />
  <div v-else-if="boot.status === 'loading'" class="grid min-h-screen place-items-center">
    <div class="flex flex-col items-center gap-4">
      <SealMark :size="84" class="animate-pulse text-teal" />
      <p class="text-[15px] text-muted">Abriendo la biblioteca…</p>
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

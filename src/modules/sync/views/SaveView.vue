<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { IconRefresh, IconDownload, IconUpload, IconLogout, IconLogin } from '@tabler/icons-vue'
import { db } from '@/db/database'
import PageHeader from '@/modules/shared/components/PageHeader.vue'
import { useMemberStore } from '@/stores/member'
import { useSyncStore } from '@/stores/sync'
import { exportDoc } from '../doc'

const sync = useSyncStore()
const member = useMemberStore()
const oldInput = ref('')
const oldMsg = ref('')
const oldOk = ref(false)
const busy = ref(false)
const fileMsg = ref('')
const now = ref(Date.now())
const tick = setInterval(() => (now.value = Date.now()), 15_000)
onBeforeUnmount(() => clearInterval(tick))

const statusText = computed(() => {
  switch (sync.status) {
    case 'syncing':
      return 'Sincronizando…'
    case 'offline':
      return 'Sin conexión: los cambios se suben al volver'
    case 'error':
      return `No se pudo sincronizar: ${sync.error}`
    case 'off':
      return 'Solo en este dispositivo'
    default: {
      if (!sync.lastSync) return 'Conectado'
      const s = Math.round((now.value - new Date(sync.lastSync).getTime()) / 1000)
      return s < 60 ? 'Sincronizado hace un momento' : `Sincronizado hace ${Math.round(s / 60)} min`
    }
  }
})

async function bring() {
  busy.value = true
  oldMsg.value = ''
  const err = await sync.bringOldGame(oldInput.value)
  oldOk.value = !err
  oldMsg.value = err ?? 'Listo: ese progreso ya está en tu silla. No necesitas más el código.'
  if (!err) oldInput.value = ''
  busy.value = false
}
async function download() {
  const doc = await exportDoc(db)
  const url = URL.createObjectURL(new Blob([JSON.stringify(doc, null, 2)], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `guia-para-la-accion-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(url)
}
async function upload(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  ;(e.target as HTMLInputElement).value = ''
  if (!file) return
  try {
    await sync.importFile(JSON.parse(await file.text()))
    fileMsg.value = 'Partida cargada y mezclada con la tuya.'
  } catch (err) {
    fileMsg.value = err instanceof Error ? err.message : String(err)
  }
}
</script>

<template>
  <div class="flex flex-col gap-8">
    <PageHeader eyebrow="mi silla" :title="member.me ? `${member.me.name}, silla ${member.me.seat}` : 'Mi silla'" lede="Tu progreso, notas y marcadores te siguen a cualquier dispositivo donde entres con tu clave personal." />

    <section class="card flex flex-col gap-4 !p-5 sm:!p-6">
      <div class="flex flex-wrap items-center gap-2">
        <span class="h-2 w-2 rounded-full" :class="sync.status === 'error' ? 'bg-red' : sync.status === 'offline' ? 'bg-gold' : 'bg-teal'"></span>
        <span class="text-[15px]" :class="sync.status === 'error' ? 'text-red' : 'text-muted'">{{ statusText }}</span>
      </div>
      <div class="flex flex-wrap gap-2">
        <button class="btn-ghost" :disabled="sync.status === 'syncing'" @click="sync.syncNow()"><IconRefresh :size="18" /> Sincronizar ahora</button>
        <button class="btn-ghost" @click="member.leave()"><IconLogout :size="18" /> Salir de este dispositivo</button>
      </div>
      <p class="text-[15px] text-muted">Si pierdes tu clave, pide una nueva al administrador. Tu progreso no se borra.</p>
    </section>

    <form class="card flex flex-col gap-3 !p-5" @submit.prevent="bring">
      <h2 class="text-xl font-bold">Traer mi progreso anterior</h2>
      <p class="text-[15px] text-muted">Si antes usabas un código que empieza por GT, escríbelo una sola vez. Se mezcla con lo que ya tienes; no se pierde nada.</p>
      <input v-model="oldInput" class="field" placeholder="GT-XXXX-XXXX-XXXX" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Código de progreso anterior" />
      <p v-if="oldMsg" class="text-[15px]" :class="oldOk ? 'text-teal' : 'text-red'" role="status">{{ oldMsg }}</p>
      <button class="btn-primary self-start" :disabled="busy || !oldInput.trim()"><IconLogin :size="18" /> Traer progreso</button>
    </form>

    <!-- Archivo -->
    <section class="card flex flex-col gap-3 !p-5">
      <span class="eyebrow">copia de seguridad</span>
      <h2 class="text-xl font-bold">Guardar la partida en un archivo</h2>
      <p class="text-[15px] text-muted">Descarga tu partida completa o carga una guardada. Al cargarla se mezcla con la actual.</p>
      <div class="flex flex-wrap gap-2">
        <button class="btn-ghost" @click="download"><IconDownload :size="18" /> Descargar partida</button>
        <label class="btn-ghost cursor-pointer"><IconUpload :size="18" /> Cargar partida<input type="file" accept="application/json,.json" class="sr-only" @change="upload" /></label>
      </div>
      <p v-if="fileMsg" class="font-mono text-[13px] text-muted">{{ fileMsg }}</p>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { IconCopy, IconCheck, IconRefresh, IconDownload, IconUpload, IconEye, IconEyeOff, IconLogout, IconPlus, IconLogin } from '@tabler/icons-vue'
import { db } from '@/db/database'
import PageHeader from '@/modules/shared/components/PageHeader.vue'
import { useSyncStore } from '@/stores/sync'
import { exportDoc } from '../doc'

const sync = useSyncStore()
const joinInput = ref('')
const joinError = ref('')
const busy = ref(false)
const reveal = ref(false)
const copied = ref(false)
const fileMsg = ref('')
const confirmLeave = ref(false)
const now = ref(Date.now())
const tick = setInterval(() => (now.value = Date.now()), 15_000)
onBeforeUnmount(() => clearInterval(tick))

// Oculto muestra solo el último bloque, para reconocerlo sin exponerlo.
const shownCode = computed(() => (!sync.code ? '' : reveal.value ? sync.code : `GT-••••-••••-${sync.code.slice(-4)}`))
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

async function create() {
  busy.value = true
  await sync.createGame()
  reveal.value = true
  busy.value = false
}
async function join() {
  busy.value = true
  joinError.value = (await sync.joinGame(joinInput.value)) ?? ''
  if (!joinError.value) joinInput.value = ''
  busy.value = false
}
async function copy() {
  if (!sync.code) return
  try {
    await navigator.clipboard.writeText(sync.code)
    copied.value = true
    setTimeout(() => (copied.value = false), 1800)
  } catch {
    reveal.value = true
  }
}
async function download() {
  const doc = await exportDoc(db)
  const url = URL.createObjectURL(new Blob([JSON.stringify(doc, null, 2)], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `game-theory-partida-${new Date().toISOString().slice(0, 10)}.json`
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
function leave() {
  sync.leave()
  confirmLeave.value = false
  reveal.value = false
}
</script>

<template>
  <div class="flex flex-col gap-8">
    <PageHeader eyebrow="partida" title="Tu partida" lede="Tu progreso, misiones, notas y marcadores te siguen a cualquier dispositivo con un código de partida. Sin cuentas ni contraseñas: el código es la llave, guárdalo bien." />

    <!-- Partida activa -->
    <section v-if="sync.code" class="card flex flex-col gap-4 !p-5 sm:!p-6">
      <div class="flex flex-wrap items-center gap-2">
        <span class="h-2 w-2 rounded-full" :class="sync.status === 'error' ? 'bg-red' : sync.status === 'offline' ? 'bg-gold' : 'bg-teal shadow-[0_0_10px_rgb(var(--gt-teal))]'"></span>
        <span class="font-mono text-[12.5px]" :class="sync.status === 'error' ? 'text-red' : 'text-muted'">{{ statusText }}</span>
      </div>
      <div class="flex flex-col gap-2">
        <span class="eyebrow">// código de partida</span>
        <div class="flex flex-wrap items-center gap-2">
          <code class="rounded-xl border border-teal/50 bg-bg px-4 py-3 font-mono text-[clamp(18px,4.5vw,24px)] font-bold tracking-[0.12em] text-teal">{{ shownCode }}</code>
          <button class="btn-ghost !px-3" :aria-label="reveal ? 'Ocultar código' : 'Mostrar código'" @click="reveal = !reveal">
            <IconEyeOff v-if="reveal" :size="18" /><IconEye v-else :size="18" />
          </button>
          <button class="btn-ghost !px-3" aria-label="Copiar código" @click="copy">
            <IconCheck v-if="copied" :size="18" class="text-teal" /><IconCopy v-else :size="18" />
          </button>
        </div>
        <p class="text-[14px] text-muted">En otro dispositivo, abre <b class="text-ink">Partida › Continuar partida</b> y escribe este código. Quien lo tenga puede ver y cambiar tu progreso: no lo compartas.</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <button class="btn-ghost" :disabled="sync.status === 'syncing'" @click="sync.syncNow()"><IconRefresh :size="18" /> Sincronizar ahora</button>
        <button v-if="!confirmLeave" class="btn-ghost" @click="confirmLeave = true"><IconLogout :size="18" /> Desconectar este dispositivo</button>
        <span v-else class="flex flex-wrap items-center gap-2 rounded-xl border border-red/50 bg-red-soft px-3 py-2 text-[14px]">
          Tus datos se quedan aquí, pero dejarán de sincronizarse.
          <button class="btn-red !py-1" @click="leave">Desconectar</button>
          <button class="btn-ghost !py-1" @click="confirmLeave = false">Cancelar</button>
        </span>
      </div>
    </section>

    <!-- Sin partida -->
    <section v-else class="grid gap-4 md:grid-cols-2">
      <div class="card flex flex-col gap-3 !p-5">
        <span class="eyebrow">// nueva partida</span>
        <h2 class="text-xl font-bold">Empezar a guardar en la nube</h2>
        <p class="text-[15px] text-muted">Crea un código para este dispositivo. Todo lo que ya leíste aquí entra en la partida.</p>
        <button class="btn-primary mt-auto self-start" :disabled="busy" @click="create"><IconPlus :size="18" /> Crear partida</button>
      </div>
      <form class="card flex flex-col gap-3 !p-5" @submit.prevent="join">
        <span class="eyebrow">// continuar partida</span>
        <h2 class="text-xl font-bold">Ya tengo un código</h2>
        <p class="text-[15px] text-muted">Escribe el código de tu partida. Lo que tengas en este dispositivo se mezcla con lo guardado; no se pierde nada.</p>
        <input v-model="joinInput" class="field font-mono uppercase tracking-[0.1em]" placeholder="GT-XXXX-XXXX-XXXX" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Código de partida" />
        <p v-if="joinError" class="text-[14px] text-red">{{ joinError }}</p>
        <button class="btn-primary mt-auto self-start" :disabled="busy || !joinInput.trim()"><IconLogin :size="18" /> Continuar</button>
      </form>
    </section>

    <!-- Archivo -->
    <section class="card flex flex-col gap-3 !p-5">
      <span class="eyebrow">// copia de seguridad</span>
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

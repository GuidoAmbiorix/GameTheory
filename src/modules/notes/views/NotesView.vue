<script setup lang="ts">
import { computed, ref } from 'vue'
import { IconDownload, IconUpload, IconBookmarkFilled, IconTrash } from '@tabler/icons-vue'
import { useLive } from '@/modules/shared/composables/useLive'
import { db } from '@/db/database'
import { deleteBookmark, deleteNote } from '@/db/queries'
import { exportUserData, importUserData } from '@/db/backup'
import PageHeader from '@/modules/shared/components/PageHeader.vue'

const notes = useLive(() => db.notes.toArray(), [])
const bookmarks = useLive(() => db.bookmarks.toArray(), [])
const books = useLive(async () => new Map((await db.books.toArray()).map((b) => [b.slug, b.title])), new Map<string, string>())
const chapterTitles = useLive(async () => new Map((await db.chapters.toArray()).map((c) => [`${c.bookSlug}#${c.number}`, c.title])), new Map<string, string>())
const conceptTerms = useLive(async () => new Map((await db.concepts.toArray()).map((c) => [c.slug, c.term])), new Map<string, string>())

const sorted = computed(() => [...notes.value].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)))
function where(n: (typeof notes.value)[number]) {
  if (n.conceptSlug) return { label: `Concepto: ${conceptTerms.value.get(n.conceptSlug) ?? n.conceptSlug}`, to: `/concepto/${n.conceptSlug}` }
  if (n.bookSlug) return { label: `${books.value.get(n.bookSlug) ?? n.bookSlug} · cap. ${n.chapter}: ${chapterTitles.value.get(`${n.bookSlug}#${n.chapter}`) ?? ''}`, to: `/libro/${n.bookSlug}/${n.chapter}` }
  return { label: 'Nota general', to: '' }
}
const fmt = (iso: string) => new Date(iso).toLocaleDateString('es-DO', { day: 'numeric', month: 'short', year: 'numeric' })

// Respaldo
const message = ref('')
const error = ref('')
const pending = ref<unknown>(null)
const pendingName = ref('')

async function exportBackup() {
  const data = await exportUserData(db)
  const blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `game-theory-respaldo-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(a.href)
  message.value = `Respaldo descargado: ${data.progress.length} capítulos leídos, ${data.notes.length} notas y ${data.bookmarks.length} marcadores.`
}
async function pickFile(e: Event) {
  error.value = ''
  message.value = ''
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  try {
    pending.value = JSON.parse(await file.text())
    pendingName.value = file.name
  } catch {
    error.value = 'El archivo no es un JSON válido.'
  }
  ;(e.target as HTMLInputElement).value = ''
}
async function confirmImport(mode: 'merge' | 'replace') {
  try {
    const r = await importUserData(db, pending.value, mode)
    message.value = `Importado: ${r.progress} capítulos leídos, ${r.notes} notas y ${r.bookmarks} marcadores (${mode === 'replace' ? 'reemplazando' : 'combinando con'} tus datos).`
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e)
  }
  pending.value = null
}
</script>

<template>
  <div class="flex flex-col gap-10">
    <PageHeader eyebrow="Lo tuyo" title="Notas y marcadores" lede="Todo lo que escribiste y marcaste mientras estudiabas. Se guarda en este navegador; descarga un respaldo de vez en cuando." />

    <section class="flex flex-col gap-3">
      <h2 class="text-2xl font-bold">Marcadores</h2>
      <p v-if="!bookmarks.length" class="text-muted">Todavía no tienes marcadores. Usa "Agregar marcador" en cualquier capítulo.</p>
      <div v-for="b in bookmarks" :key="b.id" class="card flex items-center gap-3 !p-4">
        <IconBookmarkFilled :size="20" class="flex-none text-gold" />
        <RouterLink :to="b.route" class="min-w-0 flex-1 font-semibold hover:underline">{{ b.label }}</RouterLink>
        <button class="text-muted hover:text-red" :aria-label="`Quitar marcador ${b.label}`" @click="deleteBookmark(b.id!)"><IconTrash :size="18" /></button>
      </div>
    </section>

    <section class="flex flex-col gap-3">
      <h2 class="text-2xl font-bold">Notas <span class="font-mono text-base text-muted">({{ notes.length }})</span></h2>
      <p v-if="!notes.length" class="text-muted">Todavía no tienes notas. Puedes escribirlas al final de cada capítulo o en la página de un concepto.</p>
      <div v-for="n in sorted" :key="n.id" class="card flex flex-col gap-2 !p-4">
        <RouterLink v-if="where(n).to" :to="where(n).to" class="eyebrow hover:underline">{{ where(n).label }}</RouterLink>
        <p class="whitespace-pre-line">{{ n.text }}</p>
        <div class="flex items-center gap-3 text-sm text-muted">
          <span>{{ fmt(n.updatedAt) }}</span>
          <button class="underline hover:text-red" @click="deleteNote(n.id!)">Borrar</button>
        </div>
      </div>
    </section>

    <section class="flex flex-col gap-4 rounded-2xl border border-teal/40 bg-surface p-6">
      <h2 class="text-2xl font-bold">Respaldo</h2>
      <p class="text-muted">Tu progreso, notas y marcadores viven en la base de datos de este navegador. Si borras los datos del navegador o cambias de computadora, los pierdes. Descarga un respaldo y vuelve a cargarlo cuando lo necesites.</p>
      <div class="flex flex-wrap gap-3">
        <button class="btn-primary" @click="exportBackup"><IconDownload :size="18" /> Descargar respaldo</button>
        <label class="btn-ghost cursor-pointer"><IconUpload :size="18" /> Cargar respaldo<input id="backup-file" type="file" accept="application/json,.json" class="sr-only" @change="pickFile" /></label>
      </div>
      <div v-if="pending" class="soft-box flex flex-col gap-3 bg-gold-soft">
        <p><b>{{ pendingName }}</b>: ¿cómo quieres cargarlo?</p>
        <div class="flex flex-wrap gap-2">
          <button class="btn-primary" @click="confirmImport('merge')">Combinar con lo que tengo</button>
          <button class="btn-red" @click="confirmImport('replace')">Reemplazar todo lo que tengo</button>
          <button class="btn-ghost" @click="pending = null">Cancelar</button>
        </div>
        <p class="text-sm">Reemplazar borra tu progreso, notas y marcadores actuales y deja solo los del archivo.</p>
      </div>
      <p v-if="message" class="soft-box bg-teal-soft" role="status">{{ message }}</p>
      <p v-if="error" class="soft-box bg-red-soft" role="alert">{{ error }}</p>
    </section>
  </div>
</template>

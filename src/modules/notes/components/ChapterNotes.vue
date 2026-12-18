<script setup lang="ts">
import { ref } from 'vue'
import { useLive } from '@/modules/shared/composables/useLive'
import { db } from '@/db/database'
import { addNote, deleteNote, updateNote } from '@/db/queries'

const props = defineProps<{ bookSlug?: string; chapter?: number; conceptSlug?: string }>()

const notes = useLive(
  () =>
    props.conceptSlug
      ? db.notes.where('conceptSlug').equals(props.conceptSlug).toArray()
      : db.notes.where('[bookSlug+chapter]').equals([props.bookSlug!, props.chapter!]).toArray(),
  [],
  () => [props.bookSlug, props.chapter, props.conceptSlug],
)
const draft = ref('')
const editing = ref<number | null>(null)
const editText = ref('')
const confirmDelete = ref<number | null>(null)

async function save() {
  if (!draft.value.trim()) return
  await addNote({ bookSlug: props.bookSlug, chapter: props.chapter, conceptSlug: props.conceptSlug, text: draft.value.trim() })
  draft.value = ''
}
function startEdit(id: number, text: string) {
  editing.value = id
  editText.value = text
}
async function saveEdit() {
  if (editing.value !== null && editText.value.trim()) await updateNote(editing.value, editText.value.trim())
  editing.value = null
}
async function remove(id: number) {
  await deleteNote(id)
  confirmDelete.value = null
}
const fmt = (iso: string) => new Date(iso).toLocaleDateString('es-DO', { day: 'numeric', month: 'short', year: 'numeric' })
</script>

<template>
  <div class="flex flex-col gap-3">
    <div v-for="n in notes" :key="n.id" class="card flex flex-col gap-2 !p-4">
      <template v-if="editing === n.id">
        <textarea :id="`note-edit-${n.id}`" v-model="editText" class="field min-h-[90px]" aria-label="Editar nota"></textarea>
        <div class="flex gap-2">
          <button class="btn-primary" @click="saveEdit">Guardar</button>
          <button class="btn-ghost" @click="editing = null">Cancelar</button>
        </div>
      </template>
      <template v-else>
        <p class="whitespace-pre-line">{{ n.text }}</p>
        <div class="flex flex-wrap items-center gap-3 text-sm text-muted">
          <span>{{ fmt(n.updatedAt) }}</span>
          <button class="underline hover:text-ink" @click="startEdit(n.id!, n.text)">Editar</button>
          <template v-if="confirmDelete === n.id">
            <span class="text-red">¿Borrar esta nota?</span>
            <button class="font-bold text-red underline" @click="remove(n.id!)">Sí, borrar</button>
            <button class="underline" @click="confirmDelete = null">No</button>
          </template>
          <button v-else class="underline hover:text-red" @click="confirmDelete = n.id!">Borrar</button>
        </div>
      </template>
    </div>
    <textarea :id="`note-new-${bookSlug ?? ''}-${chapter ?? ''}-${conceptSlug ?? ''}`" v-model="draft" class="field min-h-[90px]" placeholder="Escribe una nota personal…" aria-label="Nueva nota"></textarea>
    <button class="btn-primary self-start" :disabled="!draft.trim()" @click="save">Guardar nota</button>
  </div>
</template>

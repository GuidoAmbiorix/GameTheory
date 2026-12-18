import { defineStore } from 'pinia'
import { ref } from 'vue'
import { db } from '@/db/database'
import { seedContent, type SeedResult } from '@/db/seed'
import { bundle } from '@/content'

/** Estado del arranque: siembra del contenido en IndexedDB. */
export const useBootStore = defineStore('boot', () => {
  const status = ref<'loading' | 'ready' | 'error'>('loading')
  const error = ref('')
  const result = ref<SeedResult | null>(null)

  async function boot(force = false) {
    status.value = 'loading'
    error.value = ''
    try {
      if (!('indexedDB' in window)) throw new Error('Este navegador no permite guardar datos locales (IndexedDB no está disponible).')
      result.value = await seedContent(db, bundle, { force })
      for (const i of result.value.invalid) console.warn(`[contenido] ${i.slug} omitido`, i.issues)
      status.value = 'ready'
    } catch (e) {
      error.value = e instanceof Error ? e.message : String(e)
      status.value = 'error'
    }
  }
  return { status, error, result, boot }
})

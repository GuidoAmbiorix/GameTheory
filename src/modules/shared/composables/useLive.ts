import { liveQuery, type Subscription } from 'dexie'
import { onScopeDispose, ref, watch, type Ref } from 'vue'

/**
 * Convierte una consulta de Dexie en un ref reactivo que se actualiza solo cuando cambian las tablas consultadas.
 * `deps` (opcional) vuelve a suscribir cuando cambian, por ejemplo, los parámetros de la ruta.
 */
export function useLive<T>(query: () => Promise<T>, initial: T, deps?: () => unknown): Ref<T> {
  const value = ref(initial) as Ref<T>
  let sub: Subscription | undefined
  const subscribe = () => {
    sub?.unsubscribe()
    sub = liveQuery(query).subscribe({
      next: (v) => (value.value = v),
      error: (e) => console.error('[useLive]', e),
    })
  }
  if (deps) watch(deps, subscribe, { immediate: true })
  else subscribe()
  onScopeDispose(() => sub?.unsubscribe())
  return value
}

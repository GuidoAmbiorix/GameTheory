import { ref, watch, type Ref } from 'vue'
import { gameById } from './registry'
import type { GameDef } from './types'

/** Carga perezosa del juego de la ruta. */
export function useGame(id: () => string): Ref<GameDef | null> {
  const def = ref<GameDef | null>(null) as Ref<GameDef | null>
  watch(id, async (g) => {
    def.value = null
    const entry = gameById(g)
    if (entry?.load) def.value = await entry.load()
  }, { immediate: true })
  return def
}

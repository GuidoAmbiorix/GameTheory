import { defineStore } from 'pinia'
import { useDark, useToggle } from '@vueuse/core'
import { ref } from 'vue'

export const useLayoutStore = defineStore('layout', () => {
  const isDark = useDark({ storageKey: 'gt-theme' })
  const toggleDark = useToggle(isDark)
  const sidebarOpen = ref(false)
  return { isDark, toggleDark, sidebarOpen }
})

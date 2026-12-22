// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import { useBigReader } from '@/modules/reader/useBigReader'

const Probe = defineComponent({
  setup() {
    const { big, toggle } = useBigReader()
    return () => h('button', { 'data-big': '', onClick: toggle }, big.value ? 'grande' : 'normal')
  },
})
const root = document.documentElement
afterEach(() => { delete (root as { requestFullscreen?: unknown }).requestFullscreen })

describe('lectura en grande', () => {
  it('abre y cierra con el botón y con Esc, aunque no haya pantalla completa', async () => {
    const w = mount(Probe, { attachTo: document.body })
    await w.trigger('click')
    expect(w.text()).toBe('grande')
    expect(root.style.overflow).toBe('hidden')
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await w.vm.$nextTick()
    expect(w.text()).toBe('normal')
    expect(root.style.overflow).toBe('')
    w.unmount()
  })
  it('sigue en grande si el navegador niega la pantalla completa', async () => {
    root.requestFullscreen = vi.fn().mockRejectedValue(new Error('no'))
    const w = mount(Probe, { attachTo: document.body })
    await w.trigger('click')
    await Promise.resolve()
    expect(w.text()).toBe('grande')
    w.unmount()
    expect(root.style.overflow).toBe('')
  })
  it('al salir de la pantalla completa vuelve al tamaño normal', async () => {
    const w = mount(Probe, { attachTo: document.body })
    await w.trigger('click')
    document.dispatchEvent(new Event('fullscreenchange'))
    await w.vm.$nextTick()
    expect(w.text()).toBe('normal')
    w.unmount()
  })
})

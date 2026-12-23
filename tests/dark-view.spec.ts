import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp, nextTick, ref, type App } from 'vue'
import { adultBooks } from '@/content/adult'

const params = { slug: '', chapter: '' }
vi.mock('vue-router', () => ({ useRoute: () => ({ params }), useRouter: () => ({ push: vi.fn() }) }))
vi.mock('@/modules/shared/composables/useLive', () => ({
  useLive: () => ref(adultBooks.find((b) => b.slug === params.slug)?.chapters.find((c) => c.number === Number(params.chapter))),
}))
vi.mock('@/db/queries', () => ({ getChapter: vi.fn() }))

import DarkView from '@/modules/immersion/DarkView.vue'

let app: App
let el: HTMLElement
beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  app.unmount()
  el.remove()
  vi.useRealTimers()
})
function open(slug: string, chapter: number) {
  Object.assign(params, { slug, chapter: String(chapter) })
  el = document.body.appendChild(document.createElement('div'))
  app = createApp(DarkView)
  app.component('RouterLink', { template: '<a><slot /></a>' })
  app.config.warnHandler = () => {}
  app.mount(el)
}
function tap() {
  el.querySelector('main')!.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }))
  window.dispatchEvent(new KeyboardEvent('keyup', { key: ' ' }))
}
async function play(option: number) {
  el.querySelector<HTMLButtonElement>('.go')!.click()
  await nextTick()
  for (let i = 0; i < 900 && !el.querySelector('.go-now'); i++) {
    const options = el.querySelectorAll<HTMLButtonElement>('.options button')
    if (options.length) options[option].click()
    // Toca sin parar, también en el tramo final: antes eso dejaba la escena trabada.
    else tap()
    vi.advanceTimersByTime(300)
    await nextTick()
  }
  return !!el.querySelector('.go-now')
}

describe('pantalla a oscuras', () => {
  it('cada toque trae una frase, y los botones salen con la última', async () => {
    open('pideme-1', 1)
    el.querySelector<HTMLButtonElement>('.go')!.click()
    await nextTick()
    // Sin mover el reloj: si hubiera una sola espera, no se llegaría a decidir.
    for (let i = 0; i < 60 && !el.querySelector('.options'); i++) {
      tap()
      await nextTick()
    }
    const before = el.querySelector('.lines')!.textContent
    el.querySelector<HTMLButtonElement>('.options button')!.click()
    await nextTick()
    expect(el.querySelector('.lines')!.textContent).not.toBe(before)
  })
  const dark = adultBooks.flatMap((b) => b.chapters.filter((c) => c.immersion).map((c) => [b.slug, c.number] as const))
  it.each(dark)('%s %i llega al final con cualquier decisión, aunque se toque sin parar', async (slug, n) => {
    open(slug, n)
    expect(await play(0)).toBe(true)
    app.unmount()
    el.remove()
    open(slug, n)
    expect(await play(1)).toBe(true)
  })
})

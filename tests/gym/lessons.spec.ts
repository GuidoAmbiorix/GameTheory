import { expect, it } from 'vitest'
import { GYM } from '@/modules/gym/registry'
import { GYM_LESSONS } from '@/modules/gym/lessons'

it('cada ejercicio tiene una lección con preguntas bien formadas', () => {
  for (const g of GYM) {
    const l = GYM_LESSONS[g.id]
    expect(l, g.id).toBeDefined()
    const asks = l!.steps.flatMap((s) => (s.ask ? [s.ask] : []))
    expect(asks.length).toBeGreaterThanOrEqual(2)
    for (const a of asks) expect(a.options[a.answer], a.q).toBeDefined()
  }
})

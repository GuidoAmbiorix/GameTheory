import { describe, expect, it } from 'vitest'
import japones from '@/content/idiomas/japones.json'
import { validateCourse, type Course } from '@/modules/languages/course'
import { grade, STEPS } from '@/modules/languages/srs'

const course = japones as unknown as Course
const now = new Date(2026, 11, 26, 12)
const today = '2026-12-26'

describe('curso de japonés', () => {
  it('cumple el formato común a todos los idiomas', () => expect(validateCourse(course)).toEqual([]))
  it('sus frases no dejan contracciones sin hacer', () => {
    expect(course.phrases.map((p) => p.es).filter((t) => / (a|de) el [a-zñ]/.test(t))).toEqual([])
  })
})

describe('repaso de letras', () => {
  it('acertar aleja, fallar reinicia y nunca pasa del último escalón', () => {
    const a = grade(undefined, 'x', 'bien', now, today)
    expect(a).toMatchObject({ box: 1, due: '2026-12-27', since: today })
    expect(grade({ ...a, box: STEPS.length - 1 }, 'x', 'bien', now, today).box).toBe(STEPS.length - 1)
    expect(grade({ ...a, box: 5 }, 'x', 'no', now, today)).toMatchObject({ box: 0, due: today })
  })
})

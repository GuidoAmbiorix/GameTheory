import { describe, expect, it } from 'vitest'
import { pageCount, spreadStart, pageFromRatio, pageLabel, ratioOf, pagesEquivalent, shownPct } from '@/modules/reader/pages'

describe('paginación por columnas', () => {
  it('cuenta páginas a partir del ancho total', () => {
    // 3 columnas de 300 con huecos de 40: 300*3 + 40*2 = 980
    expect(pageCount(980, 300, 40)).toBe(3)
    expect(pageCount(300, 300, 40)).toBe(1)
    expect(pageCount(0, 300, 40)).toBe(1)
  })
  it('tolera redondeos de subpíxel', () => {
    expect(pageCount(979.4, 300, 40)).toBe(3)
  })
  it('alinea al inicio del pliego', () => {
    expect(spreadStart(0, 2)).toBe(0)
    expect(spreadStart(3, 2)).toBe(2)
    expect(spreadStart(5, 1)).toBe(5)
  })
  it('convierte entre página y proporción', () => {
    expect(ratioOf(0, 10)).toBe(0)
    expect(ratioOf(9, 10)).toBe(1)
    expect(pageFromRatio(1, 10)).toBe(9)
    expect(pageFromRatio(0.5, 21)).toBe(10)
    expect(pageFromRatio(0.99, 1)).toBe(0)
    expect(ratioOf(0, 1)).toBe(1)
  })
  it('al abrir dice página 1 y 0 %, y al final 100 %', () => {
    expect(pageLabel(0, 1, 8)).toBe('Páginas 1 y 2 de 8')
    expect(pageLabel(0, 0, 8)).toBe('Página 1 de 8')
    expect(pageLabel(6, 6, 7)).toBe('Página 7 de 7')
    expect(shownPct(0, 1, 8)).toBe(0)
    expect(shownPct(6, 7, 8)).toBe(100)
    expect(shownPct(0, 0, 1)).toBe(100)
  })
  it('calcula páginas estándar por caracteres', () => {
    expect(pagesEquivalent(0)).toBe(1)
    expect(pagesEquivalent(1500)).toBe(1)
    expect(pagesEquivalent(1501)).toBe(2)
  })
})
